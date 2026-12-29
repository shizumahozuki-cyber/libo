-- "Followers" becomes "Friends"; everyone keeps the choice they made.
ALTER TYPE "ProfileVisibility" RENAME VALUE 'FOLLOWERS' TO 'FRIENDS';

-- AlterEnum
ALTER TYPE "XPSource" ADD VALUE 'TOGETHER';
ALTER TYPE "XPSource" ADD VALUE 'KIN_CARE';

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "joinsSeason" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "KinSpecies" ADD COLUMN     "favouriteSnack" TEXT;

-- AlterTable
ALTER TABLE "Quest" ADD COLUMN     "seasonId" TEXT;

-- AlterTable
ALTER TABLE "UserKin" ADD COLUMN     "fed" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "hearts" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "heartsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "pettedOn" TEXT;

-- CreateTable
CREATE TABLE "Friendship" (
    "id" TEXT NOT NULL,
    "userAId" TEXT NOT NULL,
    "userBId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSnack" (
    "userId" TEXT NOT NULL,
    "snack" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "UserSnack_pkey" PRIMARY KEY ("userId","snack")
);

-- CreateTable
CREATE TABLE "SnackGift" (
    "id" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "snack" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SnackGift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Season" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "story" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "kinSpeciesId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Friendship_userBId_idx" ON "Friendship"("userBId");

-- CreateIndex
CREATE UNIQUE INDEX "Friendship_userAId_userBId_key" ON "Friendship"("userAId", "userBId");

-- CreateIndex
CREATE INDEX "SnackGift_toId_createdAt_idx" ON "SnackGift"("toId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SnackGift_fromId_toId_day_key" ON "SnackGift"("fromId", "toId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "Season_slug_key" ON "Season"("slug");

-- CreateIndex
CREATE INDEX "Season_startsAt_endsAt_idx" ON "Season"("startsAt", "endsAt");

-- AddForeignKey
ALTER TABLE "Quest" ADD CONSTRAINT "Quest_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userAId_fkey" FOREIGN KEY ("userAId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_userBId_fkey" FOREIGN KEY ("userBId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSnack" ADD CONSTRAINT "UserSnack_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SnackGift" ADD CONSTRAINT "SnackGift_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SnackGift" ADD CONSTRAINT "SnackGift_toId_fkey" FOREIGN KEY ("toId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Season" ADD CONSTRAINT "Season_kinSpeciesId_fkey" FOREIGN KEY ("kinSpeciesId") REFERENCES "KinSpecies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- People who followed each other are friends now. One-way follows were never shown anywhere and end here.
INSERT INTO "Friendship" ("id", "userAId", "userBId", "requestedById", "acceptedAt", "createdAt")
SELECT a."id", a."followerId", a."followingId", a."followerId", GREATEST(a."createdAt", b."createdAt"), LEAST(a."createdAt", b."createdAt")
FROM "Follow" a JOIN "Follow" b ON b."followerId" = a."followingId" AND b."followingId" = a."followerId"
WHERE a."followerId" COLLATE "C" < a."followingId" COLLATE "C";

DROP TABLE "Follow";
