-- CreateEnum
CREATE TYPE "RoleUtilisateur" AS ENUM ('CHEF_RESPONSABLE', 'PHARMACIEN');

-- CreateEnum
CREATE TYPE "StatutLot" AS ENUM ('ACTIF', 'EPUISE', 'PERIME', 'RETIRE');

-- CreateEnum
CREATE TYPE "TypeMouvement" AS ENUM ('ENTREE', 'SORTIE', 'PERTE', 'RETOUR', 'AJUSTEMENT');

-- CreateEnum
CREATE TYPE "MotifSortie" AS ENUM ('VENTE', 'DISPENSATION', 'DON', 'PERTE', 'TRANSFERT');

-- CreateEnum
CREATE TYPE "StatutCommande" AS ENUM ('BROUILLON', 'EN_ATTENTE_VALIDATION', 'VALIDEE', 'EN_COURS_LIVRAISON', 'LIVREE_PARTIELLE', 'LIVREE_COMPLETE', 'ANNULEE', 'REJETEE');

-- CreateEnum
CREATE TYPE "TypeAlerte" AS ENUM ('STOCK_CRITIQUE', 'STOCK_BAS', 'PEREMPTION_PROCHAINE', 'PEREMPTION_IMMINENTE', 'COMMANDE_EN_RETARD', 'COMMANDE_A_VALIDER');

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "RoleUtilisateur" NOT NULL DEFAULT 'PHARMACIEN',
    "matricule" TEXT,
    "telephone" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "derniereConnexion" TIMESTAMP(3),
    "createdBy" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicaments" (
    "id" SERIAL NOT NULL,
    "codeCip" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "forme" TEXT,
    "dosage" DOUBLE PRECISION,
    "uniteDosage" TEXT,
    "prixAchat" DECIMAL(10,2),
    "prixVente" DECIMAL(10,2),
    "seuilAlerteQte" INTEGER NOT NULL DEFAULT 30,
    "seuilAlertePeremption" INTEGER NOT NULL DEFAULT 30,
    "estActif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medicaments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fournisseurs" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT,
    "telephone" TEXT,
    "adresse" TEXT,
    "delaiLivraison" INTEGER,
    "estActif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fournisseurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lots" (
    "id" SERIAL NOT NULL,
    "numeroLotFournisseur" TEXT NOT NULL,
    "idMedicament" INTEGER NOT NULL,
    "idLivraison" INTEGER,
    "dateFabrication" TIMESTAMP(3),
    "dateExpiration" TIMESTAMP(3) NOT NULL,
    "dateReception" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "quantiteInitiale" INTEGER NOT NULL,
    "quantiteRestante" INTEGER NOT NULL,
    "prixAchatUnitaire" DECIMAL(10,2),
    "statut" "StatutLot" NOT NULL DEFAULT 'ACTIF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "livraisons" (
    "id" SERIAL NOT NULL,
    "numeroBl" TEXT NOT NULL,
    "dateLivraison" TIMESTAMP(3) NOT NULL,
    "dateReception" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "idFournisseur" INTEGER,
    "statut" TEXT NOT NULL DEFAULT 'RECUE',
    "montantTotal" DECIMAL(12,2),
    "idUtilisateur" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "livraisons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mouvements_stock" (
    "id" SERIAL NOT NULL,
    "idLot" INTEGER NOT NULL,
    "idUtilisateur" INTEGER NOT NULL,
    "type" "TypeMouvement" NOT NULL,
    "quantite" INTEGER NOT NULL,
    "motif" "MotifSortie",
    "prixUnitaire" DECIMAL(10,2),
    "numeroFacture" TEXT,
    "numeroOrdonnance" TEXT,
    "dateMouvement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "commentaire" TEXT,
    "estAnnule" BOOLEAN NOT NULL DEFAULT false,
    "annulePar" INTEGER,
    "motifAnnulation" TEXT,
    "dateAnnulation" TIMESTAMP(3),
    "idMedicament" INTEGER,

    CONSTRAINT "mouvements_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commandes" (
    "id" SERIAL NOT NULL,
    "numeroCommande" TEXT NOT NULL,
    "idFournisseur" INTEGER NOT NULL,
    "idCreateur" INTEGER NOT NULL,
    "idValidateur" INTEGER,
    "dateCommande" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateLivraisonPrevue" TIMESTAMP(3),
    "dateLivraisonReelle" TIMESTAMP(3),
    "dateValidation" TIMESTAMP(3),
    "statut" "StatutCommande" NOT NULL DEFAULT 'BROUILLON',
    "montantTotal" DECIMAL(12,2),
    "commentaire" TEXT,
    "motifRejet" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commandes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commandes_lignes" (
    "id" SERIAL NOT NULL,
    "idCommande" INTEGER NOT NULL,
    "idMedicament" INTEGER NOT NULL,
    "quantiteCommandee" INTEGER NOT NULL,
    "quantiteRecue" INTEGER NOT NULL DEFAULT 0,
    "prixUnitaire" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "commandes_lignes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alertes" (
    "id" SERIAL NOT NULL,
    "idMedicament" INTEGER,
    "idLot" INTEGER,
    "typeAlerte" "TypeAlerte" NOT NULL,
    "message" TEXT NOT NULL,
    "niveau" TEXT NOT NULL,
    "dateAlerte" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estTraitee" BOOLEAN NOT NULL DEFAULT false,
    "dateTraitement" TIMESTAMP(3),
    "traiteePar" INTEGER,
    "commentaireTraitement" TEXT,

    CONSTRAINT "alertes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logs_audit" (
    "id" SERIAL NOT NULL,
    "idUtilisateur" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" INTEGER,
    "oldState" JSONB,
    "newState" JSONB,
    "ipAdresse" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logs_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_email_key" ON "utilisateurs"("email");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_matricule_key" ON "utilisateurs"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "medicaments_codeCip_key" ON "medicaments"("codeCip");

-- CreateIndex
CREATE UNIQUE INDEX "fournisseurs_code_key" ON "fournisseurs"("code");

-- CreateIndex
CREATE INDEX "lots_idMedicament_idx" ON "lots"("idMedicament");

-- CreateIndex
CREATE INDEX "lots_dateExpiration_idx" ON "lots"("dateExpiration");

-- CreateIndex
CREATE INDEX "lots_statut_idx" ON "lots"("statut");

-- CreateIndex
CREATE UNIQUE INDEX "lots_numeroLotFournisseur_idMedicament_key" ON "lots"("numeroLotFournisseur", "idMedicament");

-- CreateIndex
CREATE UNIQUE INDEX "livraisons_numeroBl_key" ON "livraisons"("numeroBl");

-- CreateIndex
CREATE INDEX "livraisons_dateLivraison_idx" ON "livraisons"("dateLivraison");

-- CreateIndex
CREATE INDEX "mouvements_stock_idLot_idx" ON "mouvements_stock"("idLot");

-- CreateIndex
CREATE INDEX "mouvements_stock_dateMouvement_idx" ON "mouvements_stock"("dateMouvement");

-- CreateIndex
CREATE INDEX "mouvements_stock_idUtilisateur_idx" ON "mouvements_stock"("idUtilisateur");

-- CreateIndex
CREATE UNIQUE INDEX "commandes_numeroCommande_key" ON "commandes"("numeroCommande");

-- CreateIndex
CREATE INDEX "commandes_idFournisseur_idx" ON "commandes"("idFournisseur");

-- CreateIndex
CREATE INDEX "commandes_statut_idx" ON "commandes"("statut");

-- CreateIndex
CREATE UNIQUE INDEX "commandes_lignes_idCommande_idMedicament_key" ON "commandes_lignes"("idCommande", "idMedicament");

-- CreateIndex
CREATE INDEX "alertes_idMedicament_idx" ON "alertes"("idMedicament");

-- CreateIndex
CREATE INDEX "alertes_estTraitee_idx" ON "alertes"("estTraitee");

-- CreateIndex
CREATE INDEX "logs_audit_idUtilisateur_idx" ON "logs_audit"("idUtilisateur");

-- CreateIndex
CREATE INDEX "logs_audit_createdAt_idx" ON "logs_audit"("createdAt");

-- AddForeignKey
ALTER TABLE "lots" ADD CONSTRAINT "lots_idMedicament_fkey" FOREIGN KEY ("idMedicament") REFERENCES "medicaments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lots" ADD CONSTRAINT "lots_idLivraison_fkey" FOREIGN KEY ("idLivraison") REFERENCES "livraisons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "livraisons" ADD CONSTRAINT "livraisons_idFournisseur_fkey" FOREIGN KEY ("idFournisseur") REFERENCES "fournisseurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "livraisons" ADD CONSTRAINT "livraisons_idUtilisateur_fkey" FOREIGN KEY ("idUtilisateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mouvements_stock" ADD CONSTRAINT "mouvements_stock_idLot_fkey" FOREIGN KEY ("idLot") REFERENCES "lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mouvements_stock" ADD CONSTRAINT "mouvements_stock_idUtilisateur_fkey" FOREIGN KEY ("idUtilisateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mouvements_stock" ADD CONSTRAINT "mouvements_stock_idMedicament_fkey" FOREIGN KEY ("idMedicament") REFERENCES "medicaments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idFournisseur_fkey" FOREIGN KEY ("idFournisseur") REFERENCES "fournisseurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idCreateur_fkey" FOREIGN KEY ("idCreateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idValidateur_fkey" FOREIGN KEY ("idValidateur") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes_lignes" ADD CONSTRAINT "commandes_lignes_idCommande_fkey" FOREIGN KEY ("idCommande") REFERENCES "commandes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes_lignes" ADD CONSTRAINT "commandes_lignes_idMedicament_fkey" FOREIGN KEY ("idMedicament") REFERENCES "medicaments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertes" ADD CONSTRAINT "alertes_idMedicament_fkey" FOREIGN KEY ("idMedicament") REFERENCES "medicaments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertes" ADD CONSTRAINT "alertes_idLot_fkey" FOREIGN KEY ("idLot") REFERENCES "lots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alertes" ADD CONSTRAINT "alertes_traiteePar_fkey" FOREIGN KEY ("traiteePar") REFERENCES "utilisateurs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logs_audit" ADD CONSTRAINT "logs_audit_idUtilisateur_fkey" FOREIGN KEY ("idUtilisateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
