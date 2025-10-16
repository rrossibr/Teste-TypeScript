/*
  Warnings:

  - Added the required column `dataAvaliacao` to the `AvaliacaoFinal` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AvaliacaoFinal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serieId" INTEGER NOT NULL,
    "alunoId" INTEGER NOT NULL,
    "mediaAtividade" REAL NOT NULL,
    "resumoAtividades" TEXT NOT NULL,
    "dataAvaliacao" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AvaliacaoFinal_serieId_fkey" FOREIGN KEY ("serieId") REFERENCES "Serie" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AvaliacaoFinal_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_AvaliacaoFinal" ("alunoId", "createdAt", "id", "mediaAtividade", "resumoAtividades", "serieId", "updatedAt") SELECT "alunoId", "createdAt", "id", "mediaAtividade", "resumoAtividades", "serieId", "updatedAt" FROM "AvaliacaoFinal";
DROP TABLE "AvaliacaoFinal";
ALTER TABLE "new_AvaliacaoFinal" RENAME TO "AvaliacaoFinal";
CREATE UNIQUE INDEX "AvaliacaoFinal_serieId_alunoId_key" ON "AvaliacaoFinal"("serieId", "alunoId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
