-- GoAssure Initial Schema Migration
-- Generated from prisma/schema.prisma

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT,
    "passwordHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL DEFAULT '',
    "preferredTransport" TEXT NOT NULL DEFAULT 'Any',
    "budgetPreference" TEXT NOT NULL DEFAULT 'Balanced',
    "comfortLevel" TEXT NOT NULL DEFAULT 'Balanced',
    "maxTransfers" TEXT NOT NULL DEFAULT 'Any',
    "prioritiesJson" JSONB,
    "safetyWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "costWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.2,
    "timeWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.15,
    "comfortWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.15,
    "reliabilityWeight" DOUBLE PRECISION NOT NULL DEFAULT 0.15,
    "soloTravel" BOOLEAN NOT NULL DEFAULT false,
    "preferDaytime" BOOLEAN NOT NULL DEFAULT false,
    "avoidIsolated" BOOLEAN NOT NULL DEFAULT false,
    "avoidHighRisk" BOOLEAN NOT NULL DEFAULT true,
    "preferRated" BOOLEAN NOT NULL DEFAULT true,
    "preferPublic" BOOLEAN NOT NULL DEFAULT false,
    "preferDirect" BOOLEAN NOT NULL DEFAULT false,
    "maxBudget" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trip" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "originName" TEXT NOT NULL,
    "destinationName" TEXT NOT NULL,
    "originLat" DOUBLE PRECISION NOT NULL,
    "originLng" DOUBLE PRECISION NOT NULL,
    "destinationLat" DOUBLE PRECISION NOT NULL,
    "destinationLng" DOUBLE PRECISION NOT NULL,
    "travelAt" TIMESTAMP(3) NOT NULL,
    "mode" TEXT NOT NULL,
    "travelType" TEXT NOT NULL,
    "budget" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Trip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransportOption" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "providerName" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "cost" DOUBLE PRECISION,
    "durationMinutes" INTEGER,
    "comfortScore" DOUBLE PRECISION,
    "reviewScore" DOUBLE PRECISION,
    "safetyScore" DOUBLE PRECISION,
    "safetyConfidence" TEXT,
    "safetyBasisJson" JSONB,
    "sourceUrl" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TransportOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Incident" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "location" TEXT,
    "dateOccurred" TIMESTAMP(3),
    "dateReported" TIMESTAMP(3),
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "affectedRoute" TEXT,
    "affectedArea" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Accommodation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "pricePerNight" DOUBLE PRECISION,
    "reviewScore" DOUBLE PRECISION,
    "safetyScore" DOUBLE PRECISION,
    "safetyConfidence" TEXT,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Accommodation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyScore" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "confidence" TEXT NOT NULL,
    "methodologyJson" JSONB NOT NULL,
    "sourceCount" INTEGER NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SafetyScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmergencyFacility" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "phone" TEXT,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "EmergencyFacility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SecurityCheck" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "https" BOOLEAN NOT NULL,
    "validDomain" BOOLEAN NOT NULL,
    "punycode" BOOLEAN NOT NULL,
    "shortened" BOOLEAN NOT NULL,
    "reputationStatus" TEXT,
    "verdict" TEXT NOT NULL,
    "detailsJson" JSONB NOT NULL,
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recommendation" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "suitability" DOUBLE PRECISION NOT NULL,
    "reasonsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TravelReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "authorName" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "origin" TEXT,
    "routeMode" TEXT,
    "serviceType" TEXT NOT NULL DEFAULT 'Route / Journey',
    "problemCategory" TEXT,
    "rating" INTEGER NOT NULL,
    "safetyRating" INTEGER,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "travelDate" TEXT,
    "timeOfDay" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TravelReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_key" ON "UserPreference"("userId");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trip" ADD CONSTRAINT "Trip_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportOption" ADD CONSTRAINT "TransportOption_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommendation" ADD CONSTRAINT "Recommendation_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelReview" ADD CONSTRAINT "TravelReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
