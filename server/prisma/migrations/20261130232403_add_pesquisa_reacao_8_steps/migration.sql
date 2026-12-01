-- CreateTable
CREATE TABLE "PesquisaReacao" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "treinamento_id" INTEGER NOT NULL,
    "matricula_id" INTEGER,
    "nota_material_didatico" INTEGER NOT NULL,
    "nota_carga_horaria" INTEGER NOT NULL,
    "nota_tema_motivador" INTEGER NOT NULL,
    "nota_novos_conhecimentos" INTEGER NOT NULL,
    "nota_riqueza_informacoes" INTEGER NOT NULL,
    "nota_aplicabilidade_pratica" INTEGER NOT NULL,
    "nota_crescimento_profissional" INTEGER NOT NULL,
    "sugestoes_melhorias" TEXT,
    "media_geral" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PesquisaReacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PesquisaReacao_matricula_id_key" ON "PesquisaReacao"("matricula_id");

-- CreateIndex
CREATE UNIQUE INDEX "PesquisaReacao_usuario_id_treinamento_id_key" ON "PesquisaReacao"("usuario_id", "treinamento_id");

-- AddForeignKey
ALTER TABLE "PesquisaReacao" ADD CONSTRAINT "PesquisaReacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PesquisaReacao" ADD CONSTRAINT "PesquisaReacao_treinamento_id_fkey" FOREIGN KEY ("treinamento_id") REFERENCES "Treinamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PesquisaReacao" ADD CONSTRAINT "PesquisaReacao_matricula_id_fkey" FOREIGN KEY ("matricula_id") REFERENCES "Matricula"("id") ON DELETE SET NULL ON UPDATE CASCADE;
