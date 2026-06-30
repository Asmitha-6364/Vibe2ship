# Vibe2ship

Vibe2ship is a community issue reporting and civic engagement platform built with React, Vite, Express, and Google Gemini. The app allows users to report local issues, view them on a map, and access municipal insights.

## Overview

This project contains:
- A React frontend built with Vite
- A Node.js/Express backend API
- File upload support for issue reports
- Google Gemini integration for intelligent processing
- A Dockerfile for containerized deployment
- Deployment scripts for Google Cloud Run

## Prerequisites

Before deploying, make sure you have:
- A Google Cloud Project
- The Google Cloud CLI installed and authenticated
- Docker-enabled build support through Cloud Build
- A Gemini API key (optional for local development, recommended for production)

Install and authenticate the Google Cloud CLI:

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

## Local Development

Install dependencies:

```bash
npm install
```

Run the frontend and backend locally:

```bash
npm run start
```

The app will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## Deploy to Google Cloud Run

This repository includes deployment scripts for Linux/macOS and Windows:
- [deploy-gcp.sh](deploy-gcp.sh)
- [deploy-gcp.ps1](deploy-gcp.ps1)

### Option 1: Use the deployment scripts

On Linux/macOS:

```bash
chmod +x deploy-gcp.sh
./deploy-gcp.sh
```

On Windows PowerShell:

```powershell
./deploy-gcp.ps1
```

The scripts will:
1. Prompt for your Google Cloud Project ID
2. Prompt for your Gemini API key
3. Enable required APIs
4. Build the Docker image with Cloud Build
5. Deploy the app to Cloud Run

### Option 2: Deploy manually

Set your project:

```bash
export GCP_PROJECT_ID=YOUR_PROJECT_ID
export GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Enable required APIs:

```bash
gcloud services enable artifactregistry.googleapis.com run.googleapis.com cloudbuild.googleapis.com
```

Build and push the container image:

```bash
gcloud builds submit --tag gcr.io/$GCP_PROJECT_ID/vibe2ship:v1
```

Deploy to Cloud Run:

```bash
gcloud run deploy vibe2ship \
  --image gcr.io/$GCP_PROJECT_ID/vibe2ship:v1 \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="$GEMINI_API_KEY",JWT_SECRET="community-hero-cloud-secret-key-2026"
```

## Environment Variables

The app expects the following environment variables:
- GEMINI_API_KEY: API key for Gemini integration
- JWT_SECRET: Secret used for signing authentication tokens
- PORT: Optional, defaults to 8080 in the container

## Project Structure

```text
server/          Backend Express API
src/             React frontend
uploads/         Uploaded files directory
Dockerfile       Container configuration
deploy-gcp.sh    Linux/macOS deployment script
deploy-gcp.ps1   Windows deployment script
```

## Notes

- The Dockerfile exposes port 8080, which matches Cloud Run expectations.
- Cloud Run deployment uses the Express server as the application entry point.
- For production, consider using a stronger JWT secret and secure secret management such as Google Secret Manager.

## Troubleshooting

If deployment fails:
- Verify your Google Cloud project ID is correct
- Confirm you are authenticated with `gcloud auth login`
- Check that billing is enabled for your Google Cloud project
- Ensure the required APIs are enabled

## License

This project is for demonstration and development purposes.
