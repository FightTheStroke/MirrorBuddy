#!/usr/bin/env bash
# Creates the read-only Azure identity used by .github/workflows/azure-deployment-checks.yml.
#
#   ./scripts/azure/create-ci-readonly-identity.sh            # dry run: prints the plan, calls nothing
#   ./scripts/azure/create-ci-readonly-identity.sh --apply    # needs `az login` with rights to create
#                                                             # app registrations and role assignments
# Options: --subscription <id> --resource-group <name> --account <name> --repo <owner/name> --branch <name> --name <app>
#          --tenant <id>   expected tenant (default: FightTheStroke); --apply refuses any other tenant
#
# Targets the production AI resource (ADR 0183): mirrorbuddy-aoai-swc in rg-mirrorbuddy-ai.
#
# Idempotent: every object is looked up first and only created when missing. Nothing is stored:
# GitHub proves its identity with a short-lived OIDC token bound to the exact repo and branch.
set -euo pipefail

APPLY=0
SUBSCRIPTION="906ca84a-6733-4eb0-904e-c7a2fd67ef72"
EXPECTED_TENANT="86206bb7-a364-4ae5-ade6-e773578ea4dc"
RESOURCE_GROUP="rg-mirrorbuddy-ai"
ACCOUNT="mirrorbuddy-aoai-swc"
REPO="FightTheStroke/MirrorBuddy"
BRANCH="main"
APP_NAME="mirrorbuddy-ci-azure-readonly"
ROLE_NAME="MirrorBuddy CI Cognitive Services Reader"

while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --subscription) SUBSCRIPTION="$2"; shift ;;
    --resource-group) RESOURCE_GROUP="$2"; shift ;;
    --account) ACCOUNT="$2"; shift ;;
    --repo) REPO="$2"; shift ;;
    --branch) BRANCH="$2"; shift ;;
    --name) APP_NAME="$2"; shift ;;
    --tenant) EXPECTED_TENANT="$2"; shift ;;
    -h|--help) sed -n 2,13p "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

SUBJECT="repo:${REPO}:ref:refs/heads/${BRANCH}"
FED_NAME="github-${BRANCH//\//-}"

role_json() {
  cat <<JSON
{
  "Name": "${ROLE_NAME}",
  "Description": "Read accounts and deployments of Azure OpenAI/Cognitive Services; used by MirrorBuddy CI.",
  "Actions": [
    "Microsoft.CognitiveServices/accounts/read",
    "Microsoft.CognitiveServices/accounts/deployments/read"
  ],
  "NotActions": [],
  "AssignableScopes": ["${1}"]
}
JSON
}

if [ "$APPLY" -eq 0 ]; then
  cat <<PLAN
DRY RUN (no Azure call is made). With --apply this would:
  1. require the az login to be in tenant ${EXPECTED_TENANT}, then use subscription ${SUBSCRIPTION}
  2. verify resource group '${RESOURCE_GROUP}' exists in it
  3. create the Entra app registration + service principal '${APP_NAME}' (if missing)
  4. add the federated credential '${FED_NAME}'
       issuer   https://token.actions.githubusercontent.com
       subject  ${SUBJECT}
       audience api://AzureADTokenExchange
  5. create the custom role '${ROLE_NAME}' (assignable within the resource group), with only:
       Microsoft.CognitiveServices/accounts/read
       Microsoft.CognitiveServices/accounts/deployments/read
  6. assign that role to the service principal on the AI account '${ACCOUNT}' only
     (not on the resource group: it also holds a key vault)
  7. print the three values and the exact 'gh variable set' commands
Re-run with --apply to execute.
PLAN
  exit 0
fi

command -v az >/dev/null || { echo "Azure CLI not installed" >&2; exit 1; }
az account show --only-show-errors >/dev/null 2>&1 || { echo "Run 'az login' first" >&2; exit 1; }

az account set --subscription "$SUBSCRIPTION" \
  || { echo "Subscription ${SUBSCRIPTION} is not reachable from this login. Run: az login --tenant ${EXPECTED_TENANT}" >&2; exit 1; }
TENANT=$(az account show --query tenantId -o tsv)
if [ "$TENANT" != "$EXPECTED_TENANT" ]; then
  echo "Refusing: logged-in tenant is ${TENANT}, expected ${EXPECTED_TENANT}. Nothing was created." >&2
  exit 1
fi
ROLE_SCOPE="/subscriptions/${SUBSCRIPTION}/resourceGroups/${RESOURCE_GROUP}"
az group show --name "$RESOURCE_GROUP" --query id -o tsv >/dev/null \
  || { echo "Resource group ${RESOURCE_GROUP} not found in subscription ${SUBSCRIPTION}" >&2; exit 1; }
SCOPE=$(az cognitiveservices account show --name "$ACCOUNT" --resource-group "$RESOURCE_GROUP" --query id -o tsv) \
  || { echo "AI account ${ACCOUNT} not found in ${RESOURCE_GROUP}" >&2; exit 1; }

APP_ID=$(az ad app list --display-name "$APP_NAME" --query "[0].appId" -o tsv)
if [ -z "$APP_ID" ]; then
  APP_ID=$(az ad app create --display-name "$APP_NAME" --sign-in-audience AzureADMyOrg --query appId -o tsv)
  echo "Created app registration ${APP_NAME}"
fi

SP_ID=$(az ad sp list --filter "appId eq '${APP_ID}'" --query "[0].id" -o tsv)
if [ -z "$SP_ID" ]; then
  SP_ID=$(az ad sp create --id "$APP_ID" --query id -o tsv)
  echo "Created service principal"
fi

EXISTING_FED=$(az ad app federated-credential list --id "$APP_ID" --query "[?name=='${FED_NAME}'].name" -o tsv)
if [ -z "$EXISTING_FED" ]; then
  az ad app federated-credential create --id "$APP_ID" --parameters "{\"name\":\"${FED_NAME}\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"${SUBJECT}\",\"audiences\":[\"api://AzureADTokenExchange\"]}" >/dev/null
  echo "Created federated credential for ${SUBJECT}"
fi

if [ -z "$(az role definition list --name "$ROLE_NAME" --scope "$ROLE_SCOPE" --query "[0].name" -o tsv)" ]; then
  az role definition create --role-definition "$(role_json "$ROLE_SCOPE")" >/dev/null
  echo "Created custom role ${ROLE_NAME}"
fi

if [ -z "$(az role assignment list --assignee "$SP_ID" --role "$ROLE_NAME" --scope "$SCOPE" --query "[0].id" -o tsv)" ]; then
  # A new role definition or service principal can take a minute to replicate.
  for attempt in 1 2 3 4 5 6; do
    if az role assignment create --assignee-object-id "$SP_ID" --assignee-principal-type ServicePrincipal \
      --role "$ROLE_NAME" --scope "$SCOPE" >/dev/null 2>&1; then break; fi
    [ "$attempt" -eq 6 ] && { echo "Role assignment failed after retries" >&2; exit 1; }
    sleep 20
  done
  echo "Assigned ${ROLE_NAME} on ${SCOPE}"
fi

cat <<OUT

Done. Role propagation can take a few minutes. Set the repository variables (they are IDs, not secrets):

gh variable set AZURE_CI_CLIENT_ID       --repo ${REPO} --body "${APP_ID}"
gh variable set AZURE_CI_TENANT_ID       --repo ${REPO} --body "${TENANT}"
gh variable set AZURE_CI_SUBSCRIPTION_ID --repo ${REPO} --body "${SUBSCRIPTION}"

Then run: gh workflow run azure-deployment-checks.yml --repo ${REPO}
OUT
