# Google Cloud Run Deployment Script for PowerShell
Write-Host "Starting Google Cloud Run Deployment..." -ForegroundColor Cyan

$ProjectId = Read-Host "Enter your Google Cloud Project ID"
$GeminiKey = Read-Host "Enter your Gemini API Key (or press Enter to skip)"

$ImageTag = "gcr.io/$ProjectId/vibe2ship:v1"

Write-Host "Setting active project to $ProjectId..." -ForegroundColor Yellow
gcloud config set project $ProjectId

Write-Host "Enabling necessary Google Cloud APIs..." -ForegroundColor Yellow
gcloud services enable artifactregistry.googleapis.com run.googleapis.com cloudbuild.googleapis.com

Write-Host "Building container image in Cloud Build..." -ForegroundColor Yellow
gcloud builds submit --tag $ImageTag

Write-Host "Deploying container service to Cloud Run..." -ForegroundColor Yellow
gcloud run deploy vibe2ship --image $ImageTag --platform managed --region us-central1 --allow-unauthenticated --set-env-vars GEMINI_API_KEY="$GeminiKey",JWT_SECRET="community-hero-cloud-secret-key-2026"

Write-Host "Deployment Complete! Open the public URL output by Cloud Run." -ForegroundColor Green
