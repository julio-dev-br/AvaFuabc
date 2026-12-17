-- AlterTable
ALTER TABLE "Treinamento" ADD COLUMN     "habilitar_chat" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "habilitar_forum" BOOLEAN NOT NULL DEFAULT true;
