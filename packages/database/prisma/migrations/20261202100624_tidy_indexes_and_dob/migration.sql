-- DropIndex
DROP INDEX "private"."MagicLink_token_idx";

-- AlterTable
ALTER TABLE "UserProfile" ALTER COLUMN "dateOfBirth" SET DATA TYPE DATE;
