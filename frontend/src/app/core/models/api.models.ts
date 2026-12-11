import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

export type UserRole = 'ROLE_ETUDIANT' | 'ROLE_ADMIN';

export type EtatAnnonce = 'DISPONIBLE' | 'RESERVEE' | 'VENDUE';
export type EtatProduit = 'NEUF' | 'COMME_NEUF' | 'BON_ETAT' | 'ETAT_CORRECT';
export type StatutModeration = 'EN_ATTENTE' | 'VALIDEE' | 'REJETEE';

export const ETAT_PRODUIT_LABELS: Record<EtatProduit, string> = {
  NEUF: 'Neuf',
  COMME_NEUF: 'Comme neuf',
  BON_ETAT: 'Bon état',
  ETAT_CORRECT: 'État correct',
};
export type MotifSignalement = 'CONTENU_INTERDIT' | 'ARNAQUE' | 'DOUBLON' | 'AUTRE';
export type StatutSignalement = 'OUVERT' | 'TRAITE';
export type DecisionModeration = 'VALIDER' | 'REJETER' | 'BANNIR';

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  code: string;
  message: string;
  fieldErrors: FieldErrorDetail[];
}

export interface UtilisateurResponse {
  id: number;
  nom: string;
  email: string;
  telephone: string;
  role: UserRole;
  dateInscription: string;
  filiere: string | null;
  anneeScolaire: string | null;
}

export interface RegisterRequest {
  nom: string;
  email: string;
  motDePasse: string;
  confirmationMotDePasse: string;
  telephone: string;
  filiere: string;
  anneeScolaire: string;
}

export interface LoginRequest {
  email: string;
  motDePasse: string;
}

export interface UpdateProfilRequest {
  nom: string;
  telephone: string;
  filiere?: string | null;
  anneeScolaire?: string | null;
}

export interface CategorieResponse {
  id: number;
  libelle: string;
}

export interface PhotoResponse {
  id: number;
  ordre: number;
  url: string;
}

export interface VendeurResumeResponse {
  id: number;
  nom: string;
  email: string;
  telephone: string;
  filiere: string | null;
  anneeScolaire: string | null;
}

export interface AnnonceResponse {
  id: number;
  titre: string;
  description: string;
  prix: number;
  datePublication: string;
  dateVente: string | null;
  etat: EtatAnnonce;
  etatProduit?: EtatProduit;
  statutModeration: StatutModeration;
  nombreVues?: number;
  version: number;
  categorie: CategorieResponse;
  vendeur: VendeurResumeResponse;
  photos: PhotoResponse[];
}

export interface ChangerEtatRequest {
  nouvelEtat: EtatAnnonce;
  version: number;
  acheteurId?: number | null;
}

export interface FiltreAnnonces {
  motCle?: string | null;
  categorieId?: number | null;
  prixMin?: number | null;
  prixMax?: number | null;
  page?: number;
}

export interface CataloguePageResponse {
  content: AnnonceResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CreerSignalementRequest {
  motif: MotifSignalement;
}

export interface SignalementResponse {
  id: number;
  motif: MotifSignalement;
  statut: StatutSignalement;
  dateSignalement: string;
  annonceId: number;
}

export interface SignalementAdminResponse {
  id: number;
  motif: MotifSignalement;
  statut: StatutSignalement;
  dateSignalement: string;
  dateTraitement: string | null;
  auteurId: number;
  auteurNom: string;
  auteurEmail: string;
  annonceId: number;
  annonceTitre: string;
  annoncePrix: number;
  annonceEtat: EtatAnnonce;
  annonceStatutModeration: StatutModeration;
  categorieLibelle: string;
  photoPrincipaleUrl: string | null;
  vendeurId: number;
  vendeurNom: string;
  vendeurEmail: string;
  vendeurBanni: boolean;
}

export interface DecisionModerationRequest {
  decision: DecisionModeration;
}

export interface AvisRequest {
  note: number;
  commentaire: string;
}

export interface AvisResponse {
  id: number;
  note: number;
  commentaire: string;
  achatVerifie: boolean;
  dateCreation: string;
  dateModification: string | null;
  annonceId: number;
  auteurId: number;
  auteurNom: string;
  auteurFiliere: string | null;
}

export interface AvisSummaryResponse {
  moyenneNote: number;
  totalAvis: number;
  distribution: Record<number, number>;
  vendeurMoyenneNote: number;
  vendeurTotalAvis: number;
  avis: AvisResponse[];
}

export interface AdminUserResponse {
  id: number;
  nom: string;
  email: string;
  telephone: string;
  filiere: string;
  anneeScolaire: string;
  banni: boolean;
  dateInscription: string;
}

export interface StatCountItem {
  label: string;
  count: number;
}

export interface CategorieStatItem {
  categorieId: number;
  libelle: string;
  nombreAnnonces: number;
  prixMoyen: number;
}

export interface MonthlyStatItem {
  mois: string;
  count: number;
  montant: number;
}

export interface PublicStatsResponse {
  annoncesDisponibles: number;
  etudiantsInscrits: number;
  articlesVendus: number;
  nombreCategories: number;
  repartitionParCategorie: CategorieStatItem[];
  dernieresAnnonces: AnnonceResponse[];
}

export interface AcheteurStatsResponse {
  reservationsEnCours: number;
  signalementsEmis: number;
  nouveautes7Jours: number;
  statsParCategorie: CategorieStatItem[];
}

export interface VendeurStatsResponse {
  totalAnnonces: number;
  annoncesParEtat: StatCountItem[];
  annoncesParStatutModeration: StatCountItem[];
  chiffreAffairesTotal: number;
  prixMoyen: number;
  tauxVentePourcent: number;
  ventesParMois: MonthlyStatItem[];
}

export interface AdminStatsResponse {
  signalementsOuverts: number;
  signalementsTraites: number;
  annoncesParStatutModeration: StatCountItem[];
  totalUtilisateurs: number;
  utilisateursBannis: number;
  inscriptionsParMois: MonthlyStatItem[];
  topCategories: CategorieStatItem[];
  delaiMoyenTraitementHeures: number;
}

export function extractApiError(error: unknown, fallbackMessage = 'Une erreur inattendue est survenue.'): ApiErrorResponse {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const body = error.error as Partial<ApiErrorResponse>;
    return {
      timestamp: body.timestamp ?? new Date().toISOString(),
      status: body.status ?? error.status,
      code: body.code ?? 'HTTP_ERROR',
      message: body.message || fallbackMessage,
      fieldErrors: Array.isArray(body.fieldErrors) ? body.fieldErrors : [],
    };
  }
  return {
    timestamp: new Date().toISOString(),
    status: error instanceof HttpErrorResponse ? error.status : 0,
    code: 'NETWORK_ERROR',
    message: fallbackMessage,
    fieldErrors: [],
  };
}

export function extractFieldErrorsMap(error: ApiErrorResponse): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of error.fieldErrors) {
    if (item.field && !map[item.field]) {
      map[item.field] = item.message;
    }
  }
  return map;
}

export function applyServerErrorsToForm(form: FormGroup, error: ApiErrorResponse): string[] {
  const unmapped: string[] = [];
  for (const detail of error.fieldErrors) {
    const control = form.get(detail.field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: detail.message });
      control.markAsTouched();
    } else if (detail.message) {
      unmapped.push(detail.message);
    }
  }
  return unmapped;
}
