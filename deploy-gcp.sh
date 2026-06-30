#!/bin/bash
# Google Cloud Run Deployment Script for Community Hero Platform

echo "🚀 Starting Google Cloud Run Deployment..."

# Prompt for GCP Project ID if not set
if [ -z "$GCP_PROJECT_ID" ]; then
  read -p "Enter your Google Cloud Project ID: " GCP_PROJECT_ID
fi

if [ -z "$GEMINI_KEY" ]; then
  read -p "Enter your Gemini API Key (or press Enter to skip): " GEMINI_KEY
fi

IMAGE_TAG="gcr.io/$GCP_PROJECT_ID/vibe2ship:v1"

echo "📦 Setting active project to $GCP_PROJECT_ID..."
gcloud config set project $GCP_PROJECT_ID

echo "⚙️ Enabling necessary Google Cloud APIs..."
gcloud services enable artifactregistry.googleapis.com run.googleapis.com cloudbuild.googleapis.com

echo "🛠️ Building container image in Cloud Build..."
gcloud builds submit --tag $IMAGE_TAG

echo "🚢 Deploying container service to Cloud Run..."
gcloud run deploy vibe2ship \
  --image $IMAGE_TAG \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="$GEMINI_KEY",JWT_SECRET="community-hero-cloud-secret-key-2026"

echo "✅ Deployment Complete! Check the public URL returned above by Cloud Run."
