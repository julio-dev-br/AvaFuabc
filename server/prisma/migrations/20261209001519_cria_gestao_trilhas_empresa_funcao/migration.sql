/*
  Warnings:

  - A unique constraint covering the columns `[trilha_id,treinamento_id]` on the table `TrilhaTreinamento` will be added. If there are existing duplicate values, this will fail.
  - Made the column `titulo` on table `Trilha` required. This step will fail if there are existing NULL values in that column.
  - Made the column `trilha_id` on table `TrilhaTreinamento` required. This step will fail if there are existing NULL values in that column.
  - Made the column `treinamento_id` on table `TrilhaTreinamento` required. This step will fail if there are existing NULL values in that column.
  - Made the column `ordem` on table `TrilhaTreinamento` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Trilha" ADD COLUMN     "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "obrigatoria" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "titulo" SET NOT NULL;

-- AlterTable
ALTER TABLE "TrilhaTreinamento" ALTER COLUMN "trilha_id" SET NOT NULL,
ALTER COLUMN "treinamento_id" SET NOT NULL,
ALTER COLUMN "ordem" SET NOT NULL,
ALTER COLUMN "ordem" SET DEFAULT 1;

-- CreateTable
CREATE TABLE "TrilhaPublico" (
    "id" SERIAL NOT NULL,
    "trilha_id" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "empresa_id" BIGINT,
    "cargo_id" BIGINT,
    "usuario_id" INTEGER,
    "descricao_ref" TEXT,

    CONSTRAINT "TrilhaPublico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TrilhaTreinamento_trilha_id_treinamento_id_key" ON "TrilhaTreinamento"("trilha_id", "treinamento_id");

-- AddForeignKey
ALTER TABLE "TrilhaPublico" ADD CONSTRAINT "TrilhaPublico_trilha_id_fkey" FOREIGN KEY ("trilha_id") REFERENCES "Trilha"("id") ON DELETE CASCADE ON UPDATE CASCADE;
