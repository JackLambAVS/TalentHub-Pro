#!/bin/bash
# TalentHub Pro — CloudShell Deploy Script
# Just run: bash deploy.sh

set -e

BUCKET="talenthub-frontend-089623973843"
DISTRIBUTION="E1F5AVIUQ2WY0E"

echo ""
echo "🚀 TalentHub Pro Deployer"
echo "──────────────────────────"

# 1. Unzip
echo "📦 Unpacking build..."
unzip -o deploy.zip -d build/ > /dev/null
echo "   Done."

# 2. Upload to S3
echo "☁️  Uploading to AWS S3..."
aws s3 sync build/ s3://$BUCKET --quiet
echo "   Done."

# 3. Clear CloudFront cache
echo "🔄 Clearing CloudFront cache..."
aws cloudfront create-invalidation \
  --distribution-id $DISTRIBUTION \
  --paths "/*" \
  --query 'Invalidation.Status' \
  --output text > /dev/null
echo "   Done."

echo ""
echo "✅ Deploy complete!"
echo "   Live at: https://d3iap1os5v86hp.cloudfront.net"
echo "   (Changes visible in ~30 seconds)"
echo ""
