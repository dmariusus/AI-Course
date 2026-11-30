@description('Azure region for the API resources.')
param location string = resourceGroup().location

@minLength(3)
@maxLength(24)
@description('Globally unique storage account name used by the Functions host.')
param functionStorageName string

@minLength(3)
@maxLength(24)
@description('Globally unique storage account name used only for learner progress.')
param progressStorageName string

@minLength(2)
@maxLength(55)
@description('Globally unique name for the Azure Functions app.')
param functionAppName string

@minLength(2)
@maxLength(60)
@description('Globally unique name for the Application Insights component.')
param appInsightsName string

@description('Exact HTTPS origin serving the frontend, for example https://example.azurestaticapps.net.')
param webOrigin string

@description('Exact issuer value from the external tenant OpenID Connect discovery document.')
param entraIssuer string

@description('Directory (tenant) ID of the Entra External ID tenant.')
param entraTenantId string

@description('Client ID of the API app registration in the external tenant.')
param entraApiAudience string

@description('Client ID of the SPA app registration in the external tenant.')
param entraSpaClientId string

@description('Delegated scope required by the progress API.')
param entraRequiredScope string = 'progress.manage'

@description('Azure Tables name for per-user course progress.')
param progressTableName string = 'CourseProgress'

@description('Azure Tables name for course pricing settings and paid memberships.')
param accessTableName string = 'CourseAccess'

@description('Entra app role (defined on the API app registration) that grants course administration.')
param entraAdminRole string = 'Course.Admin'

@description('Optional comma-separated course account IDs that are administrators without the app role. Use for bootstrap only.')
param courseAdminAccountIds string = ''

@secure()
@description('Optional Stripe secret key. Leave empty to manage paid access only through the admin console.')
param stripeSecretKey string = ''

@secure()
@description('Optional Stripe webhook signing secret for the billing/webhook endpoint. Required together with stripeSecretKey.')
param stripeWebhookSecret string = ''

@description('Optional Coinbase Business (CDP) secret API key name, for example organizations/{org}/apiKeys/{key}. Leave empty to turn off crypto checkout.')
param coinbaseApiKeyId string = ''

@secure()
@description('Optional Coinbase CDP secret API key (ECDSA PEM or Ed25519 base64). Required together with coinbaseApiKeyId.')
param coinbaseApiKeySecret string = ''

@secure()
@description('Optional Coinbase webhook subscription secret for the billing/coinbase-webhook endpoint. Required together with coinbaseApiKeyId.')
param coinbaseWebhookSecret string = ''

@description('Optional Android package name of the Google Play build, for example com.example.aiforeveryone. Leave empty to turn off Google Play Billing.')
param googlePlayPackageName string = ''

@description('Optional Google Play product ID (one-time product or subscription) that unlocks the full course.')
param googlePlayProductId string = ''

@allowed([
  'one-time'
  'subscription'
])
@description('Whether googlePlayProductId is a one-time product or a subscription.')
param googlePlayProductType string = 'one-time'

@secure()
@description('Optional Google Cloud service account JSON key with View financial data and Manage orders permissions in Play Console.')
param googlePlayServiceAccountJson string = ''

@description('Optional bundle ID of the App Store build. Leave empty to turn off Apple in-app purchase verification.')
param appleBundleId string = ''

@description('Optional App Store Connect product ID that unlocks the full course.')
param appleProductId string = ''

@description('Set to one-time only when the configured App Store product is non-consumable. Existing subscriptions can still be checked.')
param appleProductType string = ''

@description('Optional App Store Connect issuer ID for the In-App Purchase key.')
param appleIssuerId string = ''

@description('Optional App Store Connect In-App Purchase key ID.')
param appleKeyId string = ''

@secure()
@description('Optional App Store Connect In-App Purchase private key (.p8 contents).')
param applePrivateKey string = ''

@description('Optional Azure Communication Services endpoint used to email learner feedback. The Function App identity needs the Communication and Email Service Owner role on that resource.')
param acsEndpoint string = ''

@description('Optional verified ACS sender address for feedback email.')
param feedbackFromAddress string = ''

@description('Optional address that receives learner feedback.')
param feedbackToAddress string = ''

var tableDataContributorRoleId = '0a9a7e1f-b9d0-4cc4-a60d-0319b160aaa3'
var hostStorageConnectionString = 'DefaultEndpointsProtocol=https;AccountName=${functionStorage.name};AccountKey=${functionStorage.listKeys().keys[0].value};EndpointSuffix=${environment().suffixes.storage}'

resource functionStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: functionStorageName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

resource progressStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: progressStorageName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

resource tableService 'Microsoft.Storage/storageAccounts/tableServices@2023-05-01' = {
  parent: progressStorage
  name: 'default'
}

resource progressTable 'Microsoft.Storage/storageAccounts/tableServices/tables@2023-05-01' = {
  parent: tableService
  name: progressTableName
}

resource accessTable 'Microsoft.Storage/storageAccounts/tableServices/tables@2023-05-01' = {
  parent: tableService
  name: accessTableName
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    RetentionInDays: 30
  }
}

resource functionPlan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: '${functionAppName}-plan'
  location: location
  kind: 'functionapp'
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  properties: {
    reserved: true
  }
}

resource functionApp 'Microsoft.Web/sites@2024-04-01' = {
  name: functionAppName
  location: location
  kind: 'functionapp,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: functionPlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'Node|22'
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      cors: {
        allowedOrigins: [
          webOrigin
        ]
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'FUNCTIONS_EXTENSION_VERSION'
          value: '~4'
        }
        {
          name: 'FUNCTIONS_WORKER_RUNTIME'
          value: 'node'
        }
        {
          name: 'WEBSITE_RUN_FROM_PACKAGE'
          value: '1'
        }
        {
          name: 'AzureWebJobsStorage'
          value: hostStorageConnectionString
        }
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.properties.ConnectionString
        }
        {
          name: 'AZURE_TABLES_ENDPOINT'
          value: 'https://${progressStorage.name}.table.${environment().suffixes.storage}'
        }
        {
          name: 'AZURE_TABLE_NAME'
          value: progressTableName
        }
        {
          name: 'ENTRA_ISSUER'
          value: entraIssuer
        }
        {
          name: 'ENTRA_TENANT_ID'
          value: entraTenantId
        }
        {
          name: 'ENTRA_API_AUDIENCE'
          value: entraApiAudience
        }
        {
          name: 'ENTRA_CLIENT_ID'
          value: entraSpaClientId
        }
        {
          name: 'ENTRA_REQUIRED_SCOPE'
          value: entraRequiredScope
        }
        {
          name: 'AZURE_ACCESS_TABLE_NAME'
          value: accessTableName
        }
        {
          name: 'ENTRA_ADMIN_ROLE'
          value: entraAdminRole
        }
        {
          name: 'COURSE_ADMIN_ACCOUNT_IDS'
          value: courseAdminAccountIds
        }
        {
          name: 'WEB_ORIGIN'
          value: webOrigin
        }
        {
          name: 'STRIPE_SECRET_KEY'
          value: stripeSecretKey
        }
        {
          name: 'STRIPE_WEBHOOK_SECRET'
          value: stripeWebhookSecret
        }
        {
          name: 'COINBASE_API_KEY_ID'
          value: coinbaseApiKeyId
        }
        {
          name: 'COINBASE_API_KEY_SECRET'
          value: coinbaseApiKeySecret
        }
        {
          name: 'COINBASE_WEBHOOK_SECRET'
          value: coinbaseWebhookSecret
        }
        {
          name: 'GOOGLE_PLAY_PACKAGE_NAME'
          value: googlePlayPackageName
        }
        {
          name: 'GOOGLE_PLAY_PRODUCT_ID'
          value: googlePlayProductId
        }
        {
          name: 'GOOGLE_PLAY_PRODUCT_TYPE'
          value: googlePlayProductType
        }
        {
          name: 'GOOGLE_PLAY_SERVICE_ACCOUNT_JSON'
          value: googlePlayServiceAccountJson
        }
        {
          name: 'APPLE_BUNDLE_ID'
          value: appleBundleId
        }
        {
          name: 'APPLE_PRODUCT_ID'
          value: appleProductId
        }
        {
          name: 'APPLE_PRODUCT_TYPE'
          value: appleProductType
        }
        {
          name: 'APPLE_ISSUER_ID'
          value: appleIssuerId
        }
        {
          name: 'APPLE_KEY_ID'
          value: appleKeyId
        }
        {
          name: 'APPLE_PRIVATE_KEY'
          value: applePrivateKey
        }
        {
          name: 'ACS_ENDPOINT'
          value: acsEndpoint
        }
        {
          name: 'FEEDBACK_FROM_ADDRESS'
          value: feedbackFromAddress
        }
        {
          name: 'FEEDBACK_TO_ADDRESS'
          value: feedbackToAddress
        }
      ]
    }
  }
}

resource progressTableRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(progressTable.id, functionApp.id, tableDataContributorRoleId)
  scope: progressTable
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', tableDataContributorRoleId)
  }
}

resource accessTableRole 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(accessTable.id, functionApp.id, tableDataContributorRoleId)
  scope: accessTable
  properties: {
    principalId: functionApp.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', tableDataContributorRoleId)
  }
}

output functionHostName string = functionApp.properties.defaultHostName
output progressApiBaseUrl string = 'https://${functionApp.properties.defaultHostName}/api'
output stripeWebhookUrl string = 'https://${functionApp.properties.defaultHostName}/api/billing/webhook'
output coinbaseWebhookUrl string = 'https://${functionApp.properties.defaultHostName}/api/billing/coinbase-webhook'
output progressTableEndpoint string = 'https://${progressStorage.name}.table.${environment().suffixes.storage}'
