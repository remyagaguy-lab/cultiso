
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "site": {
          Tables: {
            "equipe": {
                  Row: { "cree_le": string; "nom": string; "role": string; "user_id": string }
                  Insert: { "cree_le"?: string; "nom": string; "role"?: string; "user_id": string }
                  Update: { "cree_le"?: string; "nom"?: string; "role"?: string; "user_id"?: string }
                  Relationships: []
                }
            "journal": {
                  Row: { "action": string; "cible": string; "detail": string; "id": number; "le": string; "objet": string; "par": string | null }
                  Insert: { "action": string; "cible"?: string; "detail"?: string; "id"?: number; "le"?: string; "objet": string; "par"?: string | null }
                  Update: { "action"?: string; "cible"?: string; "detail"?: string; "id"?: number; "le"?: string; "objet"?: string; "par"?: string | null }
                  Relationships: []
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_chiffres": { Args: never; Returns: Json },"admin_compte": { Args: { "p_id": string }; Returns: Json },"admin_comptes": { Args: { "p_recherche"?: string, "p_filtre"?: string, "p_limite"?: number, "p_decalage"?: number }; Returns: { id: string; email: string | null; nom: string | null; pays: string | null; region: string | null; cree_le: string; vu_le: string | null; suspendu: boolean; conseiller: boolean; entreprises: number; total: number }[] },"admin_entreprises": { Args: { "p_recherche"?: string, "p_statut"?: string, "p_limite"?: number, "p_decalage"?: number }; Returns: { id: string; nom: string; statut: string; pays: string | null; region: string | null; cree_le: string; proprietaire_id: string | null; proprietaire: string | null; membres: number; activites: number; projets: number; credits: number; abonnement: string | null; total: number }[] },"admin_expertises": { Args: never; Returns: { id: string; objet: string; type_expertise: string; statut: string; entreprise: string; conseiller: string | null; envoyee_le: string | null; repondue_le: string | null; cree_le: string }[] },"admin_crediter": { Args: { "p_entreprise": string, "p_montant": number, "p_raison": string }; Returns: number },"admin_suspendre": { Args: { "p_id": string, "p_suspendre": boolean }; Returns: undefined },"admin_regler_drapeau": { Args: { "p_cle": string, "p_actif": boolean }; Returns: undefined },"admin_regler_parametre": { Args: { "p_cle": string, "p_valeur": number }; Returns: undefined },"ajouter_membre": { Args: { "p_email": string, "p_nom": string, "p_role": string }; Returns: undefined },"est_admin": { Args: never; Returns: boolean },"est_super_admin": { Args: never; Returns: boolean },"est_equipe": { Args: never; Returns: boolean },"role_courant": { Args: never; Returns: string }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"compte": {
          Tables: {
            "abonnements": {
                  Row: {
                    "created_at": string,"debut": string,"entreprise_id": string,"formule": string,"id": string,"renouvellement": string | null,"statut": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"debut"?: string,"entreprise_id": string,"formule": string,"id"?: string,"renouvellement"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"debut"?: string,"entreprise_id"?: string,"formule"?: string,"id"?: string,"renouvellement"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"demandes_demo": {
                  Row: {
                    "contact": string,"cree_le": string,"entreprise": string | null,"id": string,"message": string | null,"nom": string,"note_interne": string,"statut": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact": string,"cree_le"?: string,"entreprise"?: string | null,"id"?: string,"message"?: string | null,"nom": string,"note_interne"?: string,"statut"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "contact"?: string,"cree_le"?: string,"entreprise"?: string | null,"id"?: string,"message"?: string | null,"nom"?: string,"note_interne"?: string,"statut"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"mouvements": {
                  Row: {
                    "created_at": string,"delta": number,"entreprise_id": string,"id": string,"motif": string,"reference": string | null,"solde_apres": number,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delta": number,"entreprise_id": string,"id"?: string,"motif": string,"reference"?: string | null,"solde_apres": number,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"delta"?: number,"entreprise_id"?: string,"id"?: string,"motif"?: string,"reference"?: string | null,"solde_apres"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"portefeuilles": {
                  Row: {
                    "created_at": string,"entreprise_id": string,"solde": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"entreprise_id": string,"solde"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"entreprise_id"?: string,"solde"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "appliquer":
{ Args: { "p_delta": number,"p_entreprise": string,"p_motif": string,"p_reference": string,"p_user": string }; Returns: number
                           },
"crediter":
{ Args: { "p_entreprise": string,"p_montant": number,"p_motif": string,"p_reference"?: string,"p_user"?: string }; Returns: number
                           },
"debiter":
{ Args: { "p_entreprise"?: string,"p_montant": number,"p_motif"?: string,"p_reference"?: string,"p_user": string }; Returns: number
                           },
"debiter_personnel":
{ Args: { "p_montant": number,"p_user_id": string }; Returns: number
                           },
"entreprise_payeuse":
{ Args: { "p_entreprise"?: string,"p_user": string }; Returns: string
                           },
"solde":
{ Args: { "p_entreprise"?: string,"p_user": string }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"conseil": {
          Tables: {
            "demandes": {
                  Row: {
                    "cloturee_le": string | null,"conseiller_id": string | null,"created_at": string,"demandeur_id": string,"entreprise_id": string,"envoyee_le": string | null,"id": string,"message": string | null,"objet": string,"repondue_le": string | null,"reponse": string | null,"statut": string,"type_expertise": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cloturee_le"?: string | null,"conseiller_id"?: string | null,"created_at"?: string,"demandeur_id"?: string,"entreprise_id": string,"envoyee_le"?: string | null,"id"?: string,"message"?: string | null,"objet": string,"repondue_le"?: string | null,"reponse"?: string | null,"statut"?: string,"type_expertise": string,"updated_at"?: string
                  }
                  Update: {
                    "cloturee_le"?: string | null,"conseiller_id"?: string | null,"created_at"?: string,"demandeur_id"?: string,"entreprise_id"?: string,"envoyee_le"?: string | null,"id"?: string,"message"?: string | null,"objet"?: string,"repondue_le"?: string | null,"reponse"?: string | null,"statut"?: string,"type_expertise"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"pieces": {
                  Row: {
                    "activite_id": string | null,"created_at": string,"cycle_id": string | null,"demande_id": string,"entreprise_id": string,"id": string,"libelle": string | null,"nature": string,"plan_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id"?: string | null,"created_at"?: string,"cycle_id"?: string | null,"demande_id": string,"entreprise_id": string,"id"?: string,"libelle"?: string | null,"nature": string,"plan_id"?: string | null
                  }
                  Update: {
                    "activite_id"?: string | null,"created_at"?: string,"cycle_id"?: string | null,"demande_id"?: string,"entreprise_id"?: string,"id"?: string,"libelle"?: string | null,"nature"?: string,"plan_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pieces_demande_id_entreprise_id_fkey"
      columns: ["demande_id","entreprise_id"]
isOneToOne: false
      referencedRelation: "demandes"
      referencedColumns: ["id","entreprise_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "demande_ouverte":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"piece_ouverte":
{ Args: { "p_entreprise": string,"p_id": string,"p_nature": string }; Returns: boolean
                           },
"plan_de_ligne_ouvert":
{ Args: { "p_plan": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"exploitation": {
          Tables: {
            "activites": {
                  Row: {
                    "cree_le": string,"entreprise_id": string,"id": string,"libelle": string,"libelle_cycle": string | null,"libre": boolean,"maj_le": string,"niveau_accompagnement": string,"recette_id": string | null,"responsable_id": string | null,"site_principal_id": string | null,"speculation_code": string | null,"statut": string,"type_activite": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"entreprise_id": string,"id"?: string,"libelle": string,"libelle_cycle"?: string | null,"libre"?: boolean,"maj_le"?: string,"niveau_accompagnement"?: string,"recette_id"?: string | null,"responsable_id"?: string | null,"site_principal_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"type_activite": string
                  }
                  Update: {
                    "cree_le"?: string,"entreprise_id"?: string,"id"?: string,"libelle"?: string,"libelle_cycle"?: string | null,"libre"?: boolean,"maj_le"?: string,"niveau_accompagnement"?: string,"recette_id"?: string | null,"responsable_id"?: string | null,"site_principal_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"type_activite"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activites_site_principal_id_fkey"
      columns: ["site_principal_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                },"contexte_terrain": {
                  Row: {
                    "activite_id": string | null,"cle": string,"entreprise_id": string,"id": string,"maj_le": string,"site_id": string | null,"valeur": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id"?: string | null,"cle": string,"entreprise_id": string,"id"?: string,"maj_le"?: string,"site_id"?: string | null,"valeur": NonNullable<Json>
                  }
                  Update: {
                    "activite_id"?: string | null,"cle"?: string,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"site_id"?: string | null,"valeur"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "contexte_terrain_activite_id_fkey"
      columns: ["activite_id"]
isOneToOne: false
      referencedRelation: "activites"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contexte_terrain_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                },"cycle_sites": {
                  Row: {
                    "cycle_id": string,"entreprise_id": string,"part": number | null,"site_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cycle_id": string,"entreprise_id": string,"part"?: number | null,"site_id": string
                  }
                  Update: {
                    "cycle_id"?: string,"entreprise_id"?: string,"part"?: number | null,"site_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cycle_sites_cycle_id_fkey"
      columns: ["cycle_id"]
isOneToOne: false
      referencedRelation: "cycles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cycle_sites_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                },"cycles": {
                  Row: {
                    "activite_id": string,"bilan": Json | null,"cree_le": string,"cycle_precedent_id": string | null,"debut": string | null,"entreprise_id": string,"fin_prevue": string | null,"fin_reelle": string | null,"id": string,"maj_le": string,"nom": string,"reference_id": string | null,"statut": string,"taille_unite": string | null,"taille_valeur": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id": string,"bilan"?: Json | null,"cree_le"?: string,"cycle_precedent_id"?: string | null,"debut"?: string | null,"entreprise_id": string,"fin_prevue"?: string | null,"fin_reelle"?: string | null,"id"?: string,"maj_le"?: string,"nom": string,"reference_id"?: string | null,"statut"?: string,"taille_unite"?: string | null,"taille_valeur"?: number | null
                  }
                  Update: {
                    "activite_id"?: string,"bilan"?: Json | null,"cree_le"?: string,"cycle_precedent_id"?: string | null,"debut"?: string | null,"entreprise_id"?: string,"fin_prevue"?: string | null,"fin_reelle"?: string | null,"id"?: string,"maj_le"?: string,"nom"?: string,"reference_id"?: string | null,"statut"?: string,"taille_unite"?: string | null,"taille_valeur"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cycles_cycle_precedent_id_fkey"
      columns: ["cycle_precedent_id"]
isOneToOne: false
      referencedRelation: "cycles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cycles_entreprise_id_activite_id_fkey"
      columns: ["entreprise_id","activite_id"]
isOneToOne: false
      referencedRelation: "activites"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"sites": {
                  Row: {
                    "capacite_unite": string | null,"capacite_valeur": number | null,"contour": unknown,"cree_le": string,"entreprise_id": string,"id": string,"maj_le": string,"nom": string,"note": string | null,"parent_id": string | null,"position": unknown,"surface_ha": number | null,"type_site": string,"unite_production": boolean,"ville": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capacite_unite"?: string | null,"capacite_valeur"?: number | null,"contour"?: unknown,"cree_le"?: string,"entreprise_id": string,"id"?: string,"maj_le"?: string,"nom": string,"note"?: string | null,"parent_id"?: string | null,"position"?: unknown,"surface_ha"?: number | null,"type_site": string,"unite_production"?: boolean,"ville"?: string | null
                  }
                  Update: {
                    "capacite_unite"?: string | null,"capacite_valeur"?: number | null,"contour"?: unknown,"cree_le"?: string,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"nom"?: string,"note"?: string | null,"parent_id"?: string | null,"position"?: unknown,"surface_ha"?: number | null,"type_site"?: string,"unite_production"?: boolean,"ville"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sites_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "contour_site":
{ Args: { "p_site": string }; Returns: Json
                           },
"definir_contour_site":
{ Args: { "p_geojson": Json,"p_site": string }; Returns: number
                           },
"voit_cycle":
{ Args: { "p_cycle": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"ia": {
          Tables: {
            "conversations": {
                  Row: {
                    "archivee": boolean,"cree_le": string,"entreprise_id": string | null,"epinglee": boolean,"id": string,"maj_le": string,"module": string | null,"partage_id": string | null,"titre": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archivee"?: boolean,"cree_le"?: string,"entreprise_id"?: string | null,"epinglee"?: boolean,"id"?: string,"maj_le"?: string,"module"?: string | null,"partage_id"?: string | null,"titre"?: string,"user_id"?: string
                  }
                  Update: {
                    "archivee"?: boolean,"cree_le"?: string,"entreprise_id"?: string | null,"epinglee"?: boolean,"id"?: string,"maj_le"?: string,"module"?: string | null,"partage_id"?: string | null,"titre"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"messages": {
                  Row: {
                    "contenu": string,"conversation_id": string,"cree_le": string,"id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contenu": string,"conversation_id": string,"cree_le"?: string,"id"?: string,"role": string
                  }
                  Update: {
                    "contenu"?: string,"conversation_id"?: string,"cree_le"?: string,"id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    }
                  ]
                },"savoir_documents": {
                  Row: {
                    "annee": number | null,"auteurs": string | null,"charge_le": string,"contexte_geo": string | null,"domaine": string | null,"droits": string | null,"empreinte": string | null,"id": string,"langue": string | null,"nb_morceaux": number,"pertinence": number | null,"sha256": string | null,"sous_domaine": string | null,"titre": string,"type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "annee"?: number | null,"auteurs"?: string | null,"charge_le"?: string,"contexte_geo"?: string | null,"domaine"?: string | null,"droits"?: string | null,"empreinte"?: string | null,"id": string,"langue"?: string | null,"nb_morceaux"?: number,"pertinence"?: number | null,"sha256"?: string | null,"sous_domaine"?: string | null,"titre": string,"type"?: string | null
                  }
                  Update: {
                    "annee"?: number | null,"auteurs"?: string | null,"charge_le"?: string,"contexte_geo"?: string | null,"domaine"?: string | null,"droits"?: string | null,"empreinte"?: string | null,"id"?: string,"langue"?: string | null,"nb_morceaux"?: number,"pertinence"?: number | null,"sha256"?: string | null,"sous_domaine"?: string | null,"titre"?: string,"type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"savoir_lexemes": {
                  Row: {
                    "lexeme": string,"nb": number
                  }
                  ComputedFields: never
                  Insert: {
                    "lexeme": string,"nb": number
                  }
                  Update: {
                    "lexeme"?: string,"nb"?: number
                  }
                  Relationships: [
                    
                  ]
                },"savoir_morceaux": {
                  Row: {
                    "contexte": string,"doc_id": string,"embedding": unknown,"fts": unknown,"id": number,"pages": (number)[] | null,"rang": number,"section": string | null,"texte": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contexte": string,"doc_id": string,"embedding"?: unknown,"fts"?: never,"id"?: never,"pages"?: (number)[] | null,"rang": number,"section"?: string | null,"texte": string
                  }
                  Update: {
                    "contexte"?: string,"doc_id"?: string,"embedding"?: unknown,"fts"?: never,"id"?: never,"pages"?: (number)[] | null,"rang"?: number,"section"?: string | null,"texte"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "savoir_morceaux_doc_id_fkey"
      columns: ["doc_id"]
isOneToOne: false
      referencedRelation: "savoir_documents"
      referencedColumns: ["id"]
    }
                  ]
                },"savoir_mots_vides": {
                  Row: {
                    "lexeme": string
                  }
                  ComputedFields: never
                  Insert: {
                    "lexeme": string
                  }
                  Update: {
                    "lexeme"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "chercher_savoir":
{ Args: { "p_domaine"?: string,"p_embedding"?: unknown,"p_nombre"?: number,"p_question": string }; Returns: {
              "annee": number,"contexte": string,"doc_id": string,"score": number,"section": string,"texte": string,"titre": string
            }[]
                           },
"lire_partage":
{ Args: { "p_partage": string }; Returns: {
              "contenu": string,"cree_le": string,"role": string,"titre": string
            }[]
                           },
"rafraichir_savoir_lexemes":
{ Args: Record<PropertyKey, never>; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"ops": {
          Tables: {
            "achat_lignes": {
                  Row: {
                    "achat_id": string,"activite_id": string | null,"entreprise_id": string,"id": string,"prix_unitaire": number,"produit_id": string,"quantite": number,"unite": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achat_id": string,"activite_id"?: string | null,"entreprise_id": string,"id"?: string,"prix_unitaire": number,"produit_id": string,"quantite": number,"unite": string
                  }
                  Update: {
                    "achat_id"?: string,"activite_id"?: string | null,"entreprise_id"?: string,"id"?: string,"prix_unitaire"?: number,"produit_id"?: string,"quantite"?: number,"unite"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "achat_lignes_entreprise_id_achat_id_fkey"
      columns: ["entreprise_id","achat_id"]
isOneToOne: false
      referencedRelation: "achats"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "achat_lignes_entreprise_id_achat_id_fkey"
      columns: ["entreprise_id","achat_id"]
isOneToOne: false
      referencedRelation: "dettes"
      referencedColumns: ["entreprise_id","achat_id"]
    }
                  ]
                },"achats": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"date_achat": string,"echeance": string | null,"entreprise_id": string,"fournisseur_id": string | null,"id": string,"maj_le": string,"note": string | null,"statut": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"date_achat"?: string,"echeance"?: string | null,"entreprise_id": string,"fournisseur_id"?: string | null,"id"?: string,"maj_le"?: string,"note"?: string | null,"statut"?: string
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"date_achat"?: string,"echeance"?: string | null,"entreprise_id"?: string,"fournisseur_id"?: string | null,"id"?: string,"maj_le"?: string,"note"?: string | null,"statut"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "achats_entreprise_id_fournisseur_id_fkey"
      columns: ["entreprise_id","fournisseur_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"comptes": {
                  Row: {
                    "cree_le": string,"devise": string,"entreprise_id": string,"id": string,"nom": string,"ouvert_le": string,"solde_initial": number,"type_compte": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"devise"?: string,"entreprise_id": string,"id"?: string,"nom": string,"ouvert_le"?: string,"solde_initial"?: number,"type_compte": string
                  }
                  Update: {
                    "cree_le"?: string,"devise"?: string,"entreprise_id"?: string,"id"?: string,"nom"?: string,"ouvert_le"?: string,"solde_initial"?: number,"type_compte"?: string
                  }
                  Relationships: [
                    
                  ]
                },"echeances": {
                  Row: {
                    "capital": number,"date_echeance": string,"entreprise_id": string,"financeur_id": string | null,"id": string,"interet": number,"operation_id": string | null,"reference_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capital"?: number,"date_echeance": string,"entreprise_id": string,"financeur_id"?: string | null,"id"?: string,"interet"?: number,"operation_id"?: string | null,"reference_id"?: string | null
                  }
                  Update: {
                    "capital"?: number,"date_echeance"?: string,"entreprise_id"?: string,"financeur_id"?: string | null,"id"?: string,"interet"?: number,"operation_id"?: string | null,"reference_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "echeances_entreprise_id_financeur_id_fkey"
      columns: ["entreprise_id","financeur_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "echeances_entreprise_id_operation_id_fkey"
      columns: ["entreprise_id","operation_id"]
isOneToOne: false
      referencedRelation: "operations"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"fiches_tache": {
                  Row: {
                    "action": string | null,"cree_le": string,"entreprise_id": string,"erreurs": string | null,"fiche_ref_id": string | null,"indicateur": string | null,"interet": string | null,"maj_le": string,"materiel": string | null,"produit_et_dose_bloques": boolean,"source": string | null,"statut_contenu": string,"tache_id": string,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action"?: string | null,"cree_le"?: string,"entreprise_id": string,"erreurs"?: string | null,"fiche_ref_id"?: string | null,"indicateur"?: string | null,"interet"?: string | null,"maj_le"?: string,"materiel"?: string | null,"produit_et_dose_bloques"?: boolean,"source"?: string | null,"statut_contenu"?: string,"tache_id": string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "action"?: string | null,"cree_le"?: string,"entreprise_id"?: string,"erreurs"?: string | null,"fiche_ref_id"?: string | null,"indicateur"?: string | null,"interet"?: string | null,"maj_le"?: string,"materiel"?: string | null,"produit_et_dose_bloques"?: boolean,"source"?: string | null,"statut_contenu"?: string,"tache_id"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fiches_tache_tache_id_fkey"
      columns: ["tache_id"]
isOneToOne: true
      referencedRelation: "taches"
      referencedColumns: ["id"]
    }
                  ]
                },"lots": {
                  Row: {
                    "clos": boolean,"code": string,"cree_le": string,"cycle_id": string | null,"date_peremption": string | null,"entreprise_id": string,"id": string,"lot_parent_id": string | null,"origine": string,"produit_id": string,"site_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "clos"?: boolean,"code": string,"cree_le"?: string,"cycle_id"?: string | null,"date_peremption"?: string | null,"entreprise_id": string,"id"?: string,"lot_parent_id"?: string | null,"origine": string,"produit_id": string,"site_id"?: string | null
                  }
                  Update: {
                    "clos"?: boolean,"code"?: string,"cree_le"?: string,"cycle_id"?: string | null,"date_peremption"?: string | null,"entreprise_id"?: string,"id"?: string,"lot_parent_id"?: string | null,"origine"?: string,"produit_id"?: string,"site_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lots_lot_parent_id_fkey"
      columns: ["lot_parent_id"]
isOneToOne: false
      referencedRelation: "lots"
      referencedColumns: ["id"]
    }
                  ]
                },"mouvements_stock": {
                  Row: {
                    "date_mouvement": string,"entreprise_id": string,"id": string,"lot_id": string | null,"operation_id": string,"produit_id": string,"quantite": number,"quantite_base": number,"quantite_id": string,"site_id": string | null,"unite": string,"unite_base": string,"valeur_fcfa": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "date_mouvement": string,"entreprise_id": string,"id"?: string,"lot_id"?: string | null,"operation_id": string,"produit_id": string,"quantite": number,"quantite_base": number,"quantite_id": string,"site_id"?: string | null,"unite": string,"unite_base": string,"valeur_fcfa"?: number | null
                  }
                  Update: {
                    "date_mouvement"?: string,"entreprise_id"?: string,"id"?: string,"lot_id"?: string | null,"operation_id"?: string,"produit_id"?: string,"quantite"?: number,"quantite_base"?: number,"quantite_id"?: string,"site_id"?: string | null,"unite"?: string,"unite_base"?: string,"valeur_fcfa"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mouvements_stock_entreprise_id_operation_id_fkey"
      columns: ["entreprise_id","operation_id"]
isOneToOne: false
      referencedRelation: "operations"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "mouvements_stock_quantite_id_fkey"
      columns: ["quantite_id"]
isOneToOne: true
      referencedRelation: "quantites"
      referencedColumns: ["id"]
    }
                  ]
                },"operations": {
                  Row: {
                    "achat_id": string | null,"activite_id": string | null,"compte_destination_id": string | null,"compte_id": string | null,"cree_le": string,"cycle_id": string | null,"date_operation": string,"entreprise_id": string,"id": string,"libelle": string,"maj_le": string,"montant": number | null,"note": string | null,"piece_chemin": string | null,"plan_ligne_id": string | null,"saisi_par": string | null,"site_id": string | null,"source": string,"statut": string,"tache_id": string | null,"tiers_id": string | null,"type_operation": string,"vente_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "achat_id"?: string | null,"activite_id"?: string | null,"compte_destination_id"?: string | null,"compte_id"?: string | null,"cree_le"?: string,"cycle_id"?: string | null,"date_operation"?: string,"entreprise_id": string,"id"?: string,"libelle": string,"maj_le"?: string,"montant"?: number | null,"note"?: string | null,"piece_chemin"?: string | null,"plan_ligne_id"?: string | null,"saisi_par"?: string | null,"site_id"?: string | null,"source"?: string,"statut"?: string,"tache_id"?: string | null,"tiers_id"?: string | null,"type_operation": string,"vente_id"?: string | null
                  }
                  Update: {
                    "achat_id"?: string | null,"activite_id"?: string | null,"compte_destination_id"?: string | null,"compte_id"?: string | null,"cree_le"?: string,"cycle_id"?: string | null,"date_operation"?: string,"entreprise_id"?: string,"id"?: string,"libelle"?: string,"maj_le"?: string,"montant"?: number | null,"note"?: string | null,"piece_chemin"?: string | null,"plan_ligne_id"?: string | null,"saisi_par"?: string | null,"site_id"?: string | null,"source"?: string,"statut"?: string,"tache_id"?: string | null,"tiers_id"?: string | null,"type_operation"?: string,"vente_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "operations_entreprise_id_achat_id_fkey"
      columns: ["entreprise_id","achat_id"]
isOneToOne: false
      referencedRelation: "achats"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "operations_entreprise_id_achat_id_fkey"
      columns: ["entreprise_id","achat_id"]
isOneToOne: false
      referencedRelation: "dettes"
      referencedColumns: ["entreprise_id","achat_id"]
    },{
      foreignKeyName: "operations_entreprise_id_compte_destination_id_fkey"
      columns: ["entreprise_id","compte_destination_id"]
isOneToOne: false
      referencedRelation: "comptes"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "operations_entreprise_id_compte_destination_id_fkey"
      columns: ["entreprise_id","compte_destination_id"]
isOneToOne: false
      referencedRelation: "tresorerie"
      referencedColumns: ["entreprise_id","compte_id"]
    },{
      foreignKeyName: "operations_entreprise_id_compte_id_fkey"
      columns: ["entreprise_id","compte_id"]
isOneToOne: false
      referencedRelation: "comptes"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "operations_entreprise_id_compte_id_fkey"
      columns: ["entreprise_id","compte_id"]
isOneToOne: false
      referencedRelation: "tresorerie"
      referencedColumns: ["entreprise_id","compte_id"]
    },{
      foreignKeyName: "operations_entreprise_id_tache_id_fkey"
      columns: ["entreprise_id","tache_id"]
isOneToOne: false
      referencedRelation: "taches"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "operations_entreprise_id_tiers_id_fkey"
      columns: ["entreprise_id","tiers_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "operations_entreprise_id_vente_id_fkey"
      columns: ["entreprise_id","vente_id"]
isOneToOne: false
      referencedRelation: "creances"
      referencedColumns: ["entreprise_id","vente_id"]
    },{
      foreignKeyName: "operations_entreprise_id_vente_id_fkey"
      columns: ["entreprise_id","vente_id"]
isOneToOne: false
      referencedRelation: "ventes"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"quantites": {
                  Row: {
                    "entreprise_id": string,"grandeur": string,"id": string,"lot_id": string | null,"operation_id": string,"produit_id": string | null,"role": string,"site_id": string | null,"unite": string,"valeur": number,"valeur_fcfa": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "entreprise_id": string,"grandeur": string,"id"?: string,"lot_id"?: string | null,"operation_id": string,"produit_id"?: string | null,"role": string,"site_id"?: string | null,"unite": string,"valeur": number,"valeur_fcfa"?: number | null
                  }
                  Update: {
                    "entreprise_id"?: string,"grandeur"?: string,"id"?: string,"lot_id"?: string | null,"operation_id"?: string,"produit_id"?: string | null,"role"?: string,"site_id"?: string | null,"unite"?: string,"valeur"?: number,"valeur_fcfa"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quantites_entreprise_id_lot_id_fkey"
      columns: ["entreprise_id","lot_id"]
isOneToOne: false
      referencedRelation: "lots"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "quantites_entreprise_id_operation_id_fkey"
      columns: ["entreprise_id","operation_id"]
isOneToOne: false
      referencedRelation: "operations"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"taches": {
                  Row: {
                    "activite_id": string,"assigne_a": string | null,"categorie": string | null,"cree_le": string,"criticite": string,"cycle_id": string | null,"debut": string | null,"duree_jours": number | null,"entreprise_id": string,"etape_ref_id": string | null,"etat": string,"id": string,"maj_le": string,"note": string | null,"ordre": number,"plan_ligne_id": string | null,"recurrence": Json | null,"terminee_le": string | null,"titre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id": string,"assigne_a"?: string | null,"categorie"?: string | null,"cree_le"?: string,"criticite"?: string,"cycle_id"?: string | null,"debut"?: string | null,"duree_jours"?: number | null,"entreprise_id": string,"etape_ref_id"?: string | null,"etat"?: string,"id"?: string,"maj_le"?: string,"note"?: string | null,"ordre"?: number,"plan_ligne_id"?: string | null,"recurrence"?: Json | null,"terminee_le"?: string | null,"titre": string
                  }
                  Update: {
                    "activite_id"?: string,"assigne_a"?: string | null,"categorie"?: string | null,"cree_le"?: string,"criticite"?: string,"cycle_id"?: string | null,"debut"?: string | null,"duree_jours"?: number | null,"entreprise_id"?: string,"etape_ref_id"?: string | null,"etat"?: string,"id"?: string,"maj_le"?: string,"note"?: string | null,"ordre"?: number,"plan_ligne_id"?: string | null,"recurrence"?: Json | null,"terminee_le"?: string | null,"titre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tiers": {
                  Row: {
                    "cree_le": string,"entreprise_id": string,"id": string,"maj_le": string,"nom": string,"note": string | null,"telephone": string | null,"type_tiers": string,"ville": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"entreprise_id": string,"id"?: string,"maj_le"?: string,"nom": string,"note"?: string | null,"telephone"?: string | null,"type_tiers": string,"ville"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"nom"?: string,"note"?: string | null,"telephone"?: string | null,"type_tiers"?: string,"ville"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"vente_lignes": {
                  Row: {
                    "activite_id": string | null,"entreprise_id": string,"id": string,"lot_id": string | null,"prix_unitaire": number,"produit_id": string,"quantite": number,"unite": string,"vente_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id"?: string | null,"entreprise_id": string,"id"?: string,"lot_id"?: string | null,"prix_unitaire": number,"produit_id": string,"quantite": number,"unite": string,"vente_id": string
                  }
                  Update: {
                    "activite_id"?: string | null,"entreprise_id"?: string,"id"?: string,"lot_id"?: string | null,"prix_unitaire"?: number,"produit_id"?: string,"quantite"?: number,"unite"?: string,"vente_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vente_lignes_entreprise_id_lot_id_fkey"
      columns: ["entreprise_id","lot_id"]
isOneToOne: false
      referencedRelation: "lots"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "vente_lignes_entreprise_id_vente_id_fkey"
      columns: ["entreprise_id","vente_id"]
isOneToOne: false
      referencedRelation: "creances"
      referencedColumns: ["entreprise_id","vente_id"]
    },{
      foreignKeyName: "vente_lignes_entreprise_id_vente_id_fkey"
      columns: ["entreprise_id","vente_id"]
isOneToOne: false
      referencedRelation: "ventes"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"ventes": {
                  Row: {
                    "canal": string,"client_id": string | null,"cree_le": string,"cree_par": string | null,"date_vente": string,"echeance": string | null,"entreprise_id": string,"id": string,"maj_le": string,"note": string | null,"numero": string | null,"statut": string
                  }
                  ComputedFields: never
                  Insert: {
                    "canal"?: string,"client_id"?: string | null,"cree_le"?: string,"cree_par"?: string | null,"date_vente"?: string,"echeance"?: string | null,"entreprise_id": string,"id"?: string,"maj_le"?: string,"note"?: string | null,"numero"?: string | null,"statut"?: string
                  }
                  Update: {
                    "canal"?: string,"client_id"?: string | null,"cree_le"?: string,"cree_par"?: string | null,"date_vente"?: string,"echeance"?: string | null,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"note"?: string | null,"numero"?: string | null,"statut"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ventes_entreprise_id_client_id_fkey"
      columns: ["entreprise_id","client_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                }
          }
          Views: {
            "creances": {
                  Row: {
                    "client_id": string | null,"date_vente": string,"echeance": string | null,"entreprise_id": string,"montant_du": number | null,"montant_encaisse": number | null,"statut": string,"vente_id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "client_id"?: string | null,"date_vente"?: string | null,"echeance"?: string | null,"entreprise_id"?: string | null,"montant_du"?: never,"montant_encaisse"?: never,"statut"?: string | null,"vente_id"?: string | null
                         }
                        Update: {
                           "client_id"?: string | null,"date_vente"?: string | null,"echeance"?: string | null,"entreprise_id"?: string | null,"montant_du"?: never,"montant_encaisse"?: never,"statut"?: string | null,"vente_id"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "ventes_entreprise_id_client_id_fkey"
      columns: ["entreprise_id","client_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"dettes": {
                  Row: {
                    "achat_id": string,"date_achat": string,"echeance": string | null,"entreprise_id": string,"fournisseur_id": string | null,"montant_du": number | null,"montant_paye": number | null,"statut": string
                  }
                  ComputedFields: never
                  Insert: {
                           "achat_id"?: string | null,"date_achat"?: string | null,"echeance"?: string | null,"entreprise_id"?: string | null,"fournisseur_id"?: string | null,"montant_du"?: never,"montant_paye"?: never,"statut"?: string | null
                         }
                        Update: {
                           "achat_id"?: string | null,"date_achat"?: string | null,"echeance"?: string | null,"entreprise_id"?: string | null,"fournisseur_id"?: string | null,"montant_du"?: never,"montant_paye"?: never,"statut"?: string | null
                         }
                        Relationships: [
                    {
      foreignKeyName: "achats_entreprise_id_fournisseur_id_fkey"
      columns: ["entreprise_id","fournisseur_id"]
isOneToOne: false
      referencedRelation: "tiers"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"stocks": {
                  Row: {
                    "entreprise_id": string,"lot_id": string | null,"produit_id": string,"produit_nom": string,"quantite_base": number | null,"site_id": string | null,"unite_base": string,"valeur_fcfa": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"tresorerie": {
                  Row: {
                    "compte_id": string,"entreprise_id": string,"nom": string,"solde": number | null,"type_compte": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"org": {
          Tables: {
            "acces_activites": {
                  Row: {
                    "activite_id": string,"cree_le": string,"entreprise_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id": string,"cree_le"?: string,"entreprise_id": string,"user_id": string
                  }
                  Update: {
                    "activite_id"?: string,"cree_le"?: string,"entreprise_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "acces_activites_entreprise_id_fkey"
      columns: ["entreprise_id"]
isOneToOne: false
      referencedRelation: "entreprises"
      referencedColumns: ["id"]
    }
                  ]
                },"entreprises": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"date_creation": string | null,"devise": string,"effectif_permanents": number | null,"effectif_saisonniers": number | null,"forme": string | null,"gerant_invite_operateurs": boolean,"id": string,"maj_le": string,"nom": string,"pays": string,"region": string | null,"statut": string,"ville": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"date_creation"?: string | null,"devise"?: string,"effectif_permanents"?: number | null,"effectif_saisonniers"?: number | null,"forme"?: string | null,"gerant_invite_operateurs"?: boolean,"id"?: string,"maj_le"?: string,"nom": string,"pays"?: string,"region"?: string | null,"statut"?: string,"ville"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"date_creation"?: string | null,"devise"?: string,"effectif_permanents"?: number | null,"effectif_saisonniers"?: number | null,"forme"?: string | null,"gerant_invite_operateurs"?: boolean,"id"?: string,"maj_le"?: string,"nom"?: string,"pays"?: string,"region"?: string | null,"statut"?: string,"ville"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"invitations": {
                  Row: {
                    "acceptee_le": string | null,"acceptee_par": string | null,"activite_ids": (string)[],"cloturee_le": string | null,"compte_id": string | null,"created_at": string,"delegations": (string)[],"email": string | null,"entreprise_id": string,"etat": string,"id": string,"invite_par": string | null,"jeton_expire_le": string | null,"jeton_hash": string | null,"poste": string,"role_acces": string,"statut_travail": string | null,"telephone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acceptee_le"?: string | null,"acceptee_par"?: string | null,"activite_ids"?: (string)[],"cloturee_le"?: string | null,"compte_id"?: string | null,"created_at"?: string,"delegations"?: (string)[],"email"?: string | null,"entreprise_id": string,"etat"?: string,"id"?: string,"invite_par"?: string | null,"jeton_expire_le"?: string | null,"jeton_hash"?: string | null,"poste": string,"role_acces": string,"statut_travail"?: string | null,"telephone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "acceptee_le"?: string | null,"acceptee_par"?: string | null,"activite_ids"?: (string)[],"cloturee_le"?: string | null,"compte_id"?: string | null,"created_at"?: string,"delegations"?: (string)[],"email"?: string | null,"entreprise_id"?: string,"etat"?: string,"id"?: string,"invite_par"?: string | null,"jeton_expire_le"?: string | null,"jeton_hash"?: string | null,"poste"?: string,"role_acces"?: string,"statut_travail"?: string | null,"telephone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_entreprise_id_fkey"
      columns: ["entreprise_id"]
isOneToOne: false
      referencedRelation: "entreprises"
      referencedColumns: ["id"]
    }
                  ]
                },"membres": {
                  Row: {
                    "cree_le": string,"delegations": (string)[],"entreprise_id": string,"poste": string | null,"role": string,"statut_travail": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"delegations"?: (string)[],"entreprise_id": string,"poste"?: string | null,"role": string,"statut_travail"?: string | null,"user_id": string
                  }
                  Update: {
                    "cree_le"?: string,"delegations"?: (string)[],"entreprise_id"?: string,"poste"?: string | null,"role"?: string,"statut_travail"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "membres_entreprise_id_fkey"
      columns: ["entreprise_id"]
isOneToOne: false
      referencedRelation: "entreprises"
      referencedColumns: ["id"]
    }
                  ]
                },"postes_actifs": {
                  Row: {
                    "activite_id": string | null,"activite_ids": (string)[],"created_at": string,"debut": string,"delegations": (string)[],"entreprise_id": string,"fin": string | null,"id": string,"invitation_id": string | null,"poste": string,"role_acces": string,"titulaire_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id"?: string | null,"activite_ids"?: (string)[],"created_at"?: string,"debut"?: string,"delegations"?: (string)[],"entreprise_id": string,"fin"?: string | null,"id"?: string,"invitation_id"?: string | null,"poste": string,"role_acces": string,"titulaire_id": string
                  }
                  Update: {
                    "activite_id"?: string | null,"activite_ids"?: (string)[],"created_at"?: string,"debut"?: string,"delegations"?: (string)[],"entreprise_id"?: string,"fin"?: string | null,"id"?: string,"invitation_id"?: string | null,"poste"?: string,"role_acces"?: string,"titulaire_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "postes_actifs_entreprise_id_fkey"
      columns: ["entreprise_id"]
isOneToOne: false
      referencedRelation: "entreprises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "postes_actifs_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accepter_invitation":
{ Args: { "p_jeton": string }; Returns: string
                           },
"annuler_invitation":
{ Args: { "p_invitation": string }; Returns: undefined
                           },
"delegations_du_poste":
{ Args: { "p_poste": string }; Returns: (string)[]
                           },
"desactiver_poste":
{ Args: { "p_poste_actif": string,"p_reprise"?: string }; Returns: number
                           },
"est_destinataire":
{ Args: { "p_invitation": string,"p_user": string }; Returns: boolean
                           },
"est_equipe":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"est_membre":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"est_membre_de":
{ Args: { "p_entreprise": string,"p_user": string }; Returns: boolean
                           },
"hacher_jeton":
{ Args: { "p_jeton": string }; Returns: string
                           },
"inviter":
{ Args: { "p_activites"?: (string)[],"p_delegations"?: (string)[],"p_email"?: string,"p_entreprise": string,"p_poste": string,"p_statut_travail"?: string,"p_telephone"?: string }; Returns: {
              "invitation_id": string,"jeton": string
            }[]
                           },
"nouveau_jeton":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"peut_gerer":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"peut_inviter":
{ Args: { "p_entreprise": string,"p_poste": string }; Returns: boolean
                           },
"peut_lire":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"peut_saisir":
{ Args: { "p_activite": string,"p_entreprise": string }; Returns: boolean
                           },
"peut_voir_gestion":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"rang_role":
{ Args: { "p_role": string }; Returns: number
                           },
"refuser_invitation":
{ Args: { "p_jeton": string }; Returns: undefined
                           },
"renvoyer_invitation":
{ Args: { "p_invitation": string }; Returns: string
                           },
"role_du_poste":
{ Args: { "p_poste": string }; Returns: string
                           },
"role_effectif":
{ Args: { "p_entreprise": string }; Returns: string
                           },
"role_effectif_de":
{ Args: { "p_entreprise": string,"p_user": string }; Returns: string
                           },
"voir_invitation":
{ Args: { "p_jeton": string }; Returns: {
              "activites": (string)[],"entreprise_nom": string,"invitation_id": string,"lien_valide": boolean,"poste": string
            }[]
                           },
"voit_activite":
{ Args: { "p_activite": string,"p_entreprise": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"plan": {
          Tables: {
            "activites": {
                  Row: {
                    "activite_reelle_id": string | null,"date_demarrage": string | null,"entreprise_id": string,"id": string,"libelle": string,"libre": boolean,"ordre": number,"recette_id": string | null,"site_id": string | null,"speculation_code": string | null,"taille": number | null,"type_activite": string,"unite": string | null,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_reelle_id"?: string | null,"date_demarrage"?: string | null,"entreprise_id": string,"id"?: string,"libelle": string,"libre"?: boolean,"ordre"?: number,"recette_id"?: string | null,"site_id"?: string | null,"speculation_code"?: string | null,"taille"?: number | null,"type_activite": string,"unite"?: string | null,"version_id": string
                  }
                  Update: {
                    "activite_reelle_id"?: string | null,"date_demarrage"?: string | null,"entreprise_id"?: string,"id"?: string,"libelle"?: string,"libre"?: boolean,"ordre"?: number,"recette_id"?: string | null,"site_id"?: string | null,"speculation_code"?: string | null,"taille"?: number | null,"type_activite"?: string,"unite"?: string | null,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activites_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"credits_en_cours": {
                  Row: {
                    "capital_restant_fcfa": number | null,"creancier": string | null,"cree_le": string,"entreprise_id": string,"id": string,"maj_le": string,"mensualite_fcfa": number,"mois_restants": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capital_restant_fcfa"?: number | null,"creancier"?: string | null,"cree_le"?: string,"entreprise_id": string,"id"?: string,"maj_le"?: string,"mensualite_fcfa": number,"mois_restants"?: number | null
                  }
                  Update: {
                    "capital_restant_fcfa"?: number | null,"creancier"?: string | null,"cree_le"?: string,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"mensualite_fcfa"?: number,"mois_restants"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"existant": {
                  Row: {
                    "annee": number | null,"categorie": string,"cree_le": string,"entreprise_id": string,"etat": string | null,"id": string,"libelle": string,"maj_le": string,"quantite": number | null,"valeur_estimee_fcfa": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "annee"?: number | null,"categorie": string,"cree_le"?: string,"entreprise_id": string,"etat"?: string | null,"id"?: string,"libelle": string,"maj_le"?: string,"quantite"?: number | null,"valeur_estimee_fcfa"?: number | null
                  }
                  Update: {
                    "annee"?: number | null,"categorie"?: string,"cree_le"?: string,"entreprise_id"?: string,"etat"?: string | null,"id"?: string,"libelle"?: string,"maj_le"?: string,"quantite"?: number | null,"valeur_estimee_fcfa"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"exports": {
                  Row: {
                    "chemin": string,"cree_le": string,"cree_par": string | null,"entreprise_id": string,"format": string,"id": string,"mentions": NonNullable<Json>,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chemin": string,"cree_le"?: string,"cree_par"?: string | null,"entreprise_id": string,"format": string,"id"?: string,"mentions": NonNullable<Json>,"version_id": string
                  }
                  Update: {
                    "chemin"?: string,"cree_le"?: string,"cree_par"?: string | null,"entreprise_id"?: string,"format"?: string,"id"?: string,"mentions"?: NonNullable<Json>,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exports_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"flux_internes": {
                  Row: {
                    "de_activite": string,"entreprise_id": string,"id": string,"prix_cession": number | null,"produit_id": string,"quantite": number,"unite": string,"vers_activite": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "de_activite": string,"entreprise_id": string,"id"?: string,"prix_cession"?: number | null,"produit_id": string,"quantite": number,"unite": string,"vers_activite": string,"version_id": string
                  }
                  Update: {
                    "de_activite"?: string,"entreprise_id"?: string,"id"?: string,"prix_cession"?: number | null,"produit_id"?: string,"quantite"?: number,"unite"?: string,"vers_activite"?: string,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "flux_internes_entreprise_id_de_activite_fkey"
      columns: ["entreprise_id","de_activite"]
isOneToOne: false
      referencedRelation: "activites"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "flux_internes_entreprise_id_vers_activite_fkey"
      columns: ["entreprise_id","vers_activite"]
isOneToOne: false
      referencedRelation: "activites"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "flux_internes_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"hypotheses": {
                  Row: {
                    "cle": string,"confiance": number | null,"confirmee": boolean,"entreprise_id": string,"id": string,"maj_le": string,"maj_par": string | null,"origine": string,"source_id": string | null,"temps": number,"unite": string | null,"valeur": NonNullable<Json>,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"confiance"?: number | null,"confirmee"?: boolean,"entreprise_id": string,"id"?: string,"maj_le"?: string,"maj_par"?: string | null,"origine": string,"source_id"?: string | null,"temps": number,"unite"?: string | null,"valeur": NonNullable<Json>,"version_id": string
                  }
                  Update: {
                    "cle"?: string,"confiance"?: number | null,"confirmee"?: boolean,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"maj_par"?: string | null,"origine"?: string,"source_id"?: string | null,"temps"?: number,"unite"?: string | null,"valeur"?: NonNullable<Json>,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hypotheses_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"lignes": {
                  Row: {
                    "activite_id": string | null,"ajustements": Json | null,"base": string | null,"champs_controle": Json | null,"classe": string | null,"cree_le": string,"cycles_par_an": number | null,"duree_vie_ans": number | null,"entreprise_id": string,"frequence": number | null,"id": string,"libelle": string,"maj_le": string,"modele_id": string | null,"mois": (number)[] | null,"nature": string | null,"ordre": number,"origine": string,"pertes": number | null,"prix_unitaire": number | null,"produit_id": string | null,"quantite": number | null,"quantite_optimiste": number | null,"quantite_pessimiste": number | null,"quantite_realiste": number | null,"sens": string,"source_prix": Json | null,"type": string,"unite": string | null,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activite_id"?: string | null,"ajustements"?: Json | null,"base"?: string | null,"champs_controle"?: Json | null,"classe"?: string | null,"cree_le"?: string,"cycles_par_an"?: number | null,"duree_vie_ans"?: number | null,"entreprise_id": string,"frequence"?: number | null,"id"?: string,"libelle": string,"maj_le"?: string,"modele_id"?: string | null,"mois"?: (number)[] | null,"nature"?: string | null,"ordre"?: number,"origine"?: string,"pertes"?: number | null,"prix_unitaire"?: number | null,"produit_id"?: string | null,"quantite"?: number | null,"quantite_optimiste"?: number | null,"quantite_pessimiste"?: number | null,"quantite_realiste"?: number | null,"sens": string,"source_prix"?: Json | null,"type": string,"unite"?: string | null,"version_id": string
                  }
                  Update: {
                    "activite_id"?: string | null,"ajustements"?: Json | null,"base"?: string | null,"champs_controle"?: Json | null,"classe"?: string | null,"cree_le"?: string,"cycles_par_an"?: number | null,"duree_vie_ans"?: number | null,"entreprise_id"?: string,"frequence"?: number | null,"id"?: string,"libelle"?: string,"maj_le"?: string,"modele_id"?: string | null,"mois"?: (number)[] | null,"nature"?: string | null,"ordre"?: number,"origine"?: string,"pertes"?: number | null,"prix_unitaire"?: number | null,"produit_id"?: string | null,"quantite"?: number | null,"quantite_optimiste"?: number | null,"quantite_pessimiste"?: number | null,"quantite_realiste"?: number | null,"sens"?: string,"source_prix"?: Json | null,"type"?: string,"unite"?: string | null,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lignes_entreprise_id_activite_id_fkey"
      columns: ["entreprise_id","activite_id"]
isOneToOne: false
      referencedRelation: "activites"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "lignes_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"previsions": {
                  Row: {
                    "calcule_le": string,"entrees": NonNullable<Json>,"entreprise_id": string,"id": string,"reference_id": string,"resultats": NonNullable<Json>,"version_moteur": string
                  }
                  ComputedFields: never
                  Insert: {
                    "calcule_le"?: string,"entrees": NonNullable<Json>,"entreprise_id": string,"id"?: string,"reference_id": string,"resultats": NonNullable<Json>,"version_moteur": string
                  }
                  Update: {
                    "calcule_le"?: string,"entrees"?: NonNullable<Json>,"entreprise_id"?: string,"id"?: string,"reference_id"?: string,"resultats"?: NonNullable<Json>,"version_moteur"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "previsions_entreprise_id_reference_id_fkey"
      columns: ["entreprise_id","reference_id"]
isOneToOne: false
      referencedRelation: "references"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"profils_porteur": {
                  Row: {
                    "apport_especes_fcfa": number | null,"apport_nature_fcfa": number | null,"avancement": string | null,"competence_gestion": string | null,"competence_technique": string | null,"competence_vente": string | null,"cree_le": string,"eau_debit_m3_jour": number | null,"eau_saison": string | null,"eau_source": string | null,"entreprise_id": string,"epargne_fcfa": number | null,"famille_actifs": number | null,"famille_heures_semaine": number | null,"finalites": (string)[] | null,"inconnus": (string)[],"maj_le": string,"menage_bouches": number | null,"menage_cout_vie_annuel_fcfa": number | null,"menage_personnes": number | null,"menage_revenus_exterieurs_annuels_fcfa": number | null,"sans_credit": boolean,"sans_existant": boolean,"temps_autre_activite": string | null,"temps_engagement": string | null,"temps_heures_semaine": number | null,"terre_duree_annees": number | null,"terre_extension_ha": number | null,"terre_extension_possible": boolean | null,"terre_jachere": boolean | null,"terre_pente": string | null,"terre_piece": string | null,"terre_sol": string | null,"terre_statut": string | null,"terre_surface_ha": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "apport_especes_fcfa"?: number | null,"apport_nature_fcfa"?: number | null,"avancement"?: string | null,"competence_gestion"?: string | null,"competence_technique"?: string | null,"competence_vente"?: string | null,"cree_le"?: string,"eau_debit_m3_jour"?: number | null,"eau_saison"?: string | null,"eau_source"?: string | null,"entreprise_id": string,"epargne_fcfa"?: number | null,"famille_actifs"?: number | null,"famille_heures_semaine"?: number | null,"finalites"?: (string)[] | null,"inconnus"?: (string)[],"maj_le"?: string,"menage_bouches"?: number | null,"menage_cout_vie_annuel_fcfa"?: number | null,"menage_personnes"?: number | null,"menage_revenus_exterieurs_annuels_fcfa"?: number | null,"sans_credit"?: boolean,"sans_existant"?: boolean,"temps_autre_activite"?: string | null,"temps_engagement"?: string | null,"temps_heures_semaine"?: number | null,"terre_duree_annees"?: number | null,"terre_extension_ha"?: number | null,"terre_extension_possible"?: boolean | null,"terre_jachere"?: boolean | null,"terre_pente"?: string | null,"terre_piece"?: string | null,"terre_sol"?: string | null,"terre_statut"?: string | null,"terre_surface_ha"?: number | null
                  }
                  Update: {
                    "apport_especes_fcfa"?: number | null,"apport_nature_fcfa"?: number | null,"avancement"?: string | null,"competence_gestion"?: string | null,"competence_technique"?: string | null,"competence_vente"?: string | null,"cree_le"?: string,"eau_debit_m3_jour"?: number | null,"eau_saison"?: string | null,"eau_source"?: string | null,"entreprise_id"?: string,"epargne_fcfa"?: number | null,"famille_actifs"?: number | null,"famille_heures_semaine"?: number | null,"finalites"?: (string)[] | null,"inconnus"?: (string)[],"maj_le"?: string,"menage_bouches"?: number | null,"menage_cout_vie_annuel_fcfa"?: number | null,"menage_personnes"?: number | null,"menage_revenus_exterieurs_annuels_fcfa"?: number | null,"sans_credit"?: boolean,"sans_existant"?: boolean,"temps_autre_activite"?: string | null,"temps_engagement"?: string | null,"temps_heures_semaine"?: number | null,"terre_duree_annees"?: number | null,"terre_extension_ha"?: number | null,"terre_extension_possible"?: boolean | null,"terre_jachere"?: boolean | null,"terre_pente"?: string | null,"terre_piece"?: string | null,"terre_sol"?: string | null,"terre_statut"?: string | null,"terre_surface_ha"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"projets": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"entreprise_id": string,"id": string,"maj_le": string,"niveau": string,"part_dossier": number,"statut": string,"titre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"entreprise_id": string,"id"?: string,"maj_le"?: string,"niveau"?: string,"part_dossier"?: number,"statut"?: string,"titre": string
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"entreprise_id"?: string,"id"?: string,"maj_le"?: string,"niveau"?: string,"part_dossier"?: number,"statut"?: string,"titre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"references": {
                  Row: {
                    "empreinte": string | null,"entreprise_id": string,"figee_le": string,"figee_par": string | null,"id": string,"projet_id": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "empreinte"?: string | null,"entreprise_id": string,"figee_le"?: string,"figee_par"?: string | null,"id"?: string,"projet_id": string,"version_id": string
                  }
                  Update: {
                    "empreinte"?: string | null,"entreprise_id"?: string,"figee_le"?: string,"figee_par"?: string | null,"id"?: string,"projet_id"?: string,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "references_entreprise_id_projet_id_fkey"
      columns: ["entreprise_id","projet_id"]
isOneToOne: false
      referencedRelation: "projets"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "references_entreprise_id_version_id_fkey"
      columns: ["entreprise_id","version_id"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["entreprise_id","id"]
    }
                  ]
                },"versions": {
                  Row: {
                    "calcule_le": string | null,"cree_le": string,"cree_par": string | null,"entreprise_id": string,"figee": boolean,"financement": NonNullable<Json>,"generation": Json | null,"id": string,"libelle": string | null,"maj_le": string,"numero": number,"projet_id": string,"resultats": Json | null,"revision": number,"statut": string,"variante_de": string | null,"version_moteur": string | null,"version_referentiel": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "calcule_le"?: string | null,"cree_le"?: string,"cree_par"?: string | null,"entreprise_id": string,"figee"?: boolean,"financement"?: NonNullable<Json>,"generation"?: Json | null,"id"?: string,"libelle"?: string | null,"maj_le"?: string,"numero": number,"projet_id": string,"resultats"?: Json | null,"revision"?: number,"statut"?: string,"variante_de"?: string | null,"version_moteur"?: string | null,"version_referentiel"?: number | null
                  }
                  Update: {
                    "calcule_le"?: string | null,"cree_le"?: string,"cree_par"?: string | null,"entreprise_id"?: string,"figee"?: boolean,"financement"?: NonNullable<Json>,"generation"?: Json | null,"id"?: string,"libelle"?: string | null,"maj_le"?: string,"numero"?: number,"projet_id"?: string,"resultats"?: Json | null,"revision"?: number,"statut"?: string,"variante_de"?: string | null,"version_moteur"?: string | null,"version_referentiel"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "versions_entreprise_id_projet_id_fkey"
      columns: ["entreprise_id","projet_id"]
isOneToOne: false
      referencedRelation: "projets"
      referencedColumns: ["entreprise_id","id"]
    },{
      foreignKeyName: "versions_variante_de_fkey"
      columns: ["variante_de"]
isOneToOne: false
      referencedRelation: "versions"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "peut_lire":
{ Args: { "p_entreprise": string }; Returns: boolean
                           },
"projets_comptes":
{ Args: { "p_user": string }; Returns: number
                           },
"quota_projets":
{ Args: { "p_user": string }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"prix": {
          Tables: {
            "marches": {
                  Row: {
                    "cree_le": string,"id": string,"nom": string,"pays": string,"position": unknown,"region": string | null,"type_marche": string,"ville": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"id"?: string,"nom": string,"pays"?: string,"position"?: unknown,"region"?: string | null,"type_marche"?: string,"ville"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"id"?: string,"nom"?: string,"pays"?: string,"position"?: unknown,"region"?: string | null,"type_marche"?: string,"ville"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"releves": {
                  Row: {
                    "circuit": string | null,"contributeur": string | null,"cree_le": string,"date_releve": string,"devise": string,"fiabilite": number | null,"id": string,"marche_id": string | null,"pays": string,"prix": number,"produit_id": string,"source_id": string | null,"statut": string,"texte_brut": string | null,"unite": string
                  }
                  ComputedFields: never
                  Insert: {
                    "circuit"?: string | null,"contributeur"?: string | null,"cree_le"?: string,"date_releve": string,"devise"?: string,"fiabilite"?: number | null,"id"?: string,"marche_id"?: string | null,"pays"?: string,"prix": number,"produit_id": string,"source_id"?: string | null,"statut"?: string,"texte_brut"?: string | null,"unite": string
                  }
                  Update: {
                    "circuit"?: string | null,"contributeur"?: string | null,"cree_le"?: string,"date_releve"?: string,"devise"?: string,"fiabilite"?: number | null,"id"?: string,"marche_id"?: string | null,"pays"?: string,"prix"?: number,"produit_id"?: string,"source_id"?: string | null,"statut"?: string,"texte_brut"?: string | null,"unite"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "releves_marche_id_fkey"
      columns: ["marche_id"]
isOneToOne: false
      referencedRelation: "marches"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "derniers": {
                  Row: {
                    "circuit": string | null,"date_releve": string,"devise": string,"fiabilite": number | null,"marche_id": string | null,"marche_nom": string | null,"prix": number,"produit_code": string,"produit_id": string,"produit_nom": string,"unite": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "releves_marche_id_fkey"
      columns: ["marche_id"]
isOneToOne: false
      referencedRelation: "marches"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "chercher":
{ Args: { "p_terme": string }; Returns: {
              "date_releve": string,"devise": string,"lieu": string,"prix": number,"produit": string,"source": string,"unite": string
            }[]
                           },
"cle":
{ Args: { "p_texte": string }; Returns: string
                           },
"derniers_par_nom":
{ Args: { "p_depuis": string,"p_produits": (string)[] }; Returns: {
              "date_releve": string,"lieu": string,"prix": number,"produit": string,"source": string,"unite": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"ref": {
          Tables: {
            "atlas_rendement": {
                  Row: {
                    "calcule_le": string,"cellule": string,"classe_sol": string,"irrigue": boolean,"modele": string,"mois_semis": number,"n_annees": number,"p10_kg_ha": number,"p50_kg_ha": number,"p90_kg_ha": number,"speculation_code": string,"version_calcul": string
                  }
                  ComputedFields: never
                  Insert: {
                    "calcule_le"?: string,"cellule": string,"classe_sol": string,"irrigue"?: boolean,"modele": string,"mois_semis": number,"n_annees": number,"p10_kg_ha": number,"p50_kg_ha": number,"p90_kg_ha": number,"speculation_code": string,"version_calcul": string
                  }
                  Update: {
                    "calcule_le"?: string,"cellule"?: string,"classe_sol"?: string,"irrigue"?: boolean,"modele"?: string,"mois_semis"?: number,"n_annees"?: number,"p10_kg_ha"?: number,"p50_kg_ha"?: number,"p90_kg_ha"?: number,"speculation_code"?: string,"version_calcul"?: string
                  }
                  Relationships: [
                    
                  ]
                },"baremes_credit_campagne": {
                  Row: {
                    "created_at": string,"date_source": string,"duree_max_mois": number | null,"id": string,"notes": string | null,"organisme": string | null,"plafond_par_unite": number,"produit": string | null,"source": string,"speculation_code": string,"statut": string,"taux_indicatif": number | null,"updated_at": string,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_source": string,"duree_max_mois"?: number | null,"id"?: string,"notes"?: string | null,"organisme"?: string | null,"plafond_par_unite": number,"produit"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"taux_indicatif"?: number | null,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"date_source"?: string,"duree_max_mois"?: number | null,"id"?: string,"notes"?: string | null,"organisme"?: string | null,"plafond_par_unite"?: number,"produit"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"taux_indicatif"?: number | null,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "baremes_credit_campagne_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"bornes_rendement": {
                  Row: {
                    "created_at": string,"date_source": string,"id": string,"max_par_unite": number | null,"min_par_unite": number | null,"modele_revenu_id": string,"notes": string | null,"source": string,"statut": string,"typique_par_unite": number | null,"updated_at": string,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_source": string,"id"?: string,"max_par_unite"?: number | null,"min_par_unite"?: number | null,"modele_revenu_id": string,"notes"?: string | null,"source": string,"statut"?: string,"typique_par_unite"?: number | null,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"date_source"?: string,"id"?: string,"max_par_unite"?: number | null,"min_par_unite"?: number | null,"modele_revenu_id"?: string,"notes"?: string | null,"source"?: string,"statut"?: string,"typique_par_unite"?: number | null,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bornes_rendement_modele_revenu_id_fkey"
      columns: ["modele_revenu_id"]
isOneToOne: true
      referencedRelation: "modeles_revenus"
      referencedColumns: ["id"]
    }
                  ]
                },"circuits_commercialisation": {
                  Row: {
                    "code": string,"contractuel": boolean,"created_at": string,"description": string | null,"libelle": string,"ordre": number,"source": string,"statut": string,"updated_at": string,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"contractuel"?: boolean,"created_at"?: string,"description"?: string | null,"libelle": string,"ordre"?: number,"source": string,"statut"?: string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "code"?: string,"contractuel"?: boolean,"created_at"?: string,"description"?: string | null,"libelle"?: string,"ordre"?: number,"source"?: string,"statut"?: string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"courbes_age": {
                  Row: {
                    "age_mois": number,"created_at": string,"date_source": string,"grandeur": string,"id": string,"notes": string | null,"source": string,"speculation_code": string,"statut": string,"unite": string,"updated_at": string,"valeur": number,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_mois": number,"created_at"?: string,"date_source": string,"grandeur": string,"id"?: string,"notes"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"unite": string,"updated_at"?: string,"valeur": number,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "age_mois"?: number,"created_at"?: string,"date_source"?: string,"grandeur"?: string,"id"?: string,"notes"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"unite"?: string,"updated_at"?: string,"valeur"?: number,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courbes_age_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"cultiplan_crops": {
                  Row: {
                    "base_temperature_c": number | null,"id": string,"name": string,"reference_harvest_index_pct": number | null,"slug": string,"upper_temperature_c": number | null,"water_productivity_normalized": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "base_temperature_c"?: number | null,"id"?: string,"name": string,"reference_harvest_index_pct"?: number | null,"slug": string,"upper_temperature_c"?: number | null,"water_productivity_normalized"?: number | null
                  }
                  Update: {
                    "base_temperature_c"?: number | null,"id"?: string,"name"?: string,"reference_harvest_index_pct"?: number | null,"slug"?: string,"upper_temperature_c"?: number | null,"water_productivity_normalized"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"cultiplan_soils": {
                  Row: {
                    "curve_number": number | null,"field_capacity_vol_pct": number | null,"id": string,"ksat_mm_day": number | null,"name": string,"saturation_vol_pct": number | null,"slug": string,"wilting_point_vol_pct": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "curve_number"?: number | null,"field_capacity_vol_pct"?: number | null,"id"?: string,"ksat_mm_day"?: number | null,"name": string,"saturation_vol_pct"?: number | null,"slug": string,"wilting_point_vol_pct"?: number | null
                  }
                  Update: {
                    "curve_number"?: number | null,"field_capacity_vol_pct"?: number | null,"id"?: string,"ksat_mm_day"?: number | null,"name"?: string,"saturation_vol_pct"?: number | null,"slug"?: string,"wilting_point_vol_pct"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"cultiplan_zae_togo": {
                  Row: {
                    "created_at": string | null,"description": string | null,"id": string,"name": string,"rainfall_max_mm": number | null,"rainfall_min_mm": number | null,"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string | null,"description"?: string | null,"id"?: string,"name": string,"rainfall_max_mm"?: number | null,"rainfall_min_mm"?: number | null,"zone_id": string
                  }
                  Update: {
                    "created_at"?: string | null,"description"?: string | null,"id"?: string,"name"?: string,"rainfall_max_mm"?: number | null,"rainfall_min_mm"?: number | null,"zone_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"entretien_dimensions": {
                  Row: {
                    "cle": string,"created_at": string,"libelle": string,"ordre": number,"phrase_sans_alerte": string,"regles": NonNullable<Json>,"source": string | null,"statut": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"created_at"?: string,"libelle": string,"ordre": number,"phrase_sans_alerte": string,"regles"?: NonNullable<Json>,"source"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cle"?: string,"created_at"?: string,"libelle"?: string,"ordre"?: number,"phrase_sans_alerte"?: string,"regles"?: NonNullable<Json>,"source"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"entretien_questions": {
                  Row: {
                    "aide": string | null,"cle": string,"condition": Json | null,"court": string,"created_at": string,"dimension": string | null,"essentielle": boolean,"libelle": string | null,"ordre": number,"question_terrain": string | null,"remplit": Json | null,"reponses": Json | null,"source": string | null,"statut": string,"temps": string,"type": string | null,"unite": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aide"?: string | null,"cle": string,"condition"?: Json | null,"court": string,"created_at"?: string,"dimension"?: string | null,"essentielle"?: boolean,"libelle"?: string | null,"ordre": number,"question_terrain"?: string | null,"remplit"?: Json | null,"reponses"?: Json | null,"source"?: string | null,"statut"?: string,"temps": string,"type"?: string | null,"unite"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "aide"?: string | null,"cle"?: string,"condition"?: Json | null,"court"?: string,"created_at"?: string,"dimension"?: string | null,"essentielle"?: boolean,"libelle"?: string | null,"ordre"?: number,"question_terrain"?: string | null,"remplit"?: Json | null,"reponses"?: Json | null,"source"?: string | null,"statut"?: string,"temps"?: string,"type"?: string | null,"unite"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "entretien_questions_dimension_fkey"
      columns: ["dimension"]
isOneToOne: false
      referencedRelation: "entretien_dimensions"
      referencedColumns: ["cle"]
    },{
      foreignKeyName: "entretien_questions_question_terrain_fkey"
      columns: ["question_terrain"]
isOneToOne: false
      referencedRelation: "questions_terrain"
      referencedColumns: ["cle"]
    },{
      foreignKeyName: "entretien_questions_temps_fkey"
      columns: ["temps"]
isOneToOne: false
      referencedRelation: "entretien_temps"
      referencedColumns: ["cle"]
    }
                  ]
                },"entretien_temps": {
                  Row: {
                    "cle": string,"created_at": string,"intro": string,"ordre": number,"source": string | null,"statut": string,"titre": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"created_at"?: string,"intro": string,"ordre": number,"source"?: string | null,"statut"?: string,"titre": string,"updated_at"?: string
                  }
                  Update: {
                    "cle"?: string,"created_at"?: string,"intro"?: string,"ordre"?: number,"source"?: string | null,"statut"?: string,"titre"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fiche_technique": {
                  Row: {
                    "code": string,"created_at": string,"date_source": string,"id": string,"intrant": string | null,"jours_apres_repere": number | null,"notes": string | null,"phase": string | null,"repere": string | null,"source": string,"speculation_code": string,"statut": string,"systeme": string | null,"unite": string,"updated_at": string,"valeur_max": number | null,"valeur_min": number,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"date_source": string,"id"?: string,"intrant"?: string | null,"jours_apres_repere"?: number | null,"notes"?: string | null,"phase"?: string | null,"repere"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"systeme"?: string | null,"unite": string,"updated_at"?: string,"valeur_max"?: number | null,"valeur_min": number,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"date_source"?: string,"id"?: string,"intrant"?: string | null,"jours_apres_repere"?: number | null,"notes"?: string | null,"phase"?: string | null,"repere"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"systeme"?: string | null,"unite"?: string,"updated_at"?: string,"valeur_max"?: number | null,"valeur_min"?: number,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fiche_technique_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"grandeurs": {
                  Row: {
                    "code": string,"explication": string | null,"famille": string,"libelle": string,"max_plausible": number | null,"min_plausible": number | null,"unite": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"explication"?: string | null,"famille": string,"libelle": string,"max_plausible"?: number | null,"min_plausible"?: number | null,"unite": string
                  }
                  Update: {
                    "code"?: string,"explication"?: string | null,"famille"?: string,"libelle"?: string,"max_plausible"?: number | null,"min_plausible"?: number | null,"unite"?: string
                  }
                  Relationships: [
                    
                  ]
                },"itineraire_mensuel": {
                  Row: {
                    "created_at": string,"date_source": string,"grandeur": string,"id": string,"mois_cycle": number,"notes": string | null,"source": string,"speculation_code": string,"statut": string,"type_charge": string | null,"unite": string,"updated_at": string,"valeur": number,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_source": string,"grandeur": string,"id"?: string,"mois_cycle": number,"notes"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"type_charge"?: string | null,"unite": string,"updated_at"?: string,"valeur": number,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "created_at"?: string,"date_source"?: string,"grandeur"?: string,"id"?: string,"mois_cycle"?: number,"notes"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"type_charge"?: string | null,"unite"?: string,"updated_at"?: string,"valeur"?: number,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "itineraire_mensuel_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"lien_modele_intrant": {
                  Row: {
                    "code_fiche": string,"created_at": string,"date_source": string,"id": string,"intrant": string,"modele_charge_id": string,"notes": string | null,"source": string,"statut": string,"unite_echelle": string,"unite_fiche": string,"unite_modele": string,"updated_at": string,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_fiche": string,"created_at"?: string,"date_source": string,"id"?: string,"intrant": string,"modele_charge_id": string,"notes"?: string | null,"source": string,"statut"?: string,"unite_echelle": string,"unite_fiche": string,"unite_modele": string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "code_fiche"?: string,"created_at"?: string,"date_source"?: string,"id"?: string,"intrant"?: string,"modele_charge_id"?: string,"notes"?: string | null,"source"?: string,"statut"?: string,"unite_echelle"?: string,"unite_fiche"?: string,"unite_modele"?: string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lien_modele_intrant_modele_charge_id_fkey"
      columns: ["modele_charge_id"]
isOneToOne: false
      referencedRelation: "modeles_charges"
      referencedColumns: ["id"]
    }
                  ]
                },"modeles_charges": {
                  Row: {
                    "base": string,"classe": string,"created_at": string,"duree_vie_ans": number | null,"frequence": number,"id": string,"libelle": string,"mois_decaissement": (number)[] | null,"nature": string,"ordre": number,"prix_reference": number,"produit_prix": string | null,"quantite": number,"source": string | null,"speculation_code": string,"statut": string,"type_charge": string,"unite": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "base"?: string,"classe": string,"created_at"?: string,"duree_vie_ans"?: number | null,"frequence"?: number,"id"?: string,"libelle": string,"mois_decaissement"?: (number)[] | null,"nature": string,"ordre"?: number,"prix_reference": number,"produit_prix"?: string | null,"quantite": number,"source"?: string | null,"speculation_code": string,"statut"?: string,"type_charge": string,"unite": string,"updated_at"?: string
                  }
                  Update: {
                    "base"?: string,"classe"?: string,"created_at"?: string,"duree_vie_ans"?: number | null,"frequence"?: number,"id"?: string,"libelle"?: string,"mois_decaissement"?: (number)[] | null,"nature"?: string,"ordre"?: number,"prix_reference"?: number,"produit_prix"?: string | null,"quantite"?: number,"source"?: string | null,"speculation_code"?: string,"statut"?: string,"type_charge"?: string,"unite"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "modeles_charges_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"modeles_revenus": {
                  Row: {
                    "base": string,"created_at": string,"id": string,"libelle": string,"mois_vente": (number)[] | null,"ordre": number,"pertes": number,"prix_reference": number,"produit_prix": string | null,"quantite_optimiste": number,"quantite_pessimiste": number,"quantite_realiste": number,"source": string | null,"speculation_code": string,"statut": string,"type_revenu": string,"unite": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "base"?: string,"created_at"?: string,"id"?: string,"libelle": string,"mois_vente"?: (number)[] | null,"ordre"?: number,"pertes"?: number,"prix_reference": number,"produit_prix"?: string | null,"quantite_optimiste": number,"quantite_pessimiste": number,"quantite_realiste": number,"source"?: string | null,"speculation_code": string,"statut"?: string,"type_revenu": string,"unite": string,"updated_at"?: string
                  }
                  Update: {
                    "base"?: string,"created_at"?: string,"id"?: string,"libelle"?: string,"mois_vente"?: (number)[] | null,"ordre"?: number,"pertes"?: number,"prix_reference"?: number,"produit_prix"?: string | null,"quantite_optimiste"?: number,"quantite_pessimiste"?: number,"quantite_realiste"?: number,"source"?: string | null,"speculation_code"?: string,"statut"?: string,"type_revenu"?: string,"unite"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "modeles_revenus_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"parametres_elevage": {
                  Row: {
                    "code": string,"created_at": string,"date_source": string,"id": string,"notes": string | null,"source": string,"speculation_code": string,"statut": string,"unite": string,"updated_at": string,"valeur": number,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"date_source": string,"id"?: string,"notes"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"unite": string,"updated_at"?: string,"valeur": number,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"date_source"?: string,"id"?: string,"notes"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"unite"?: string,"updated_at"?: string,"valeur"?: number,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "parametres_elevage_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"pays": {
                  Row: {
                    "actif": boolean,"code": string,"devise": string,"langues": (string)[],"nom": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"code": string,"devise": string,"langues"?: (string)[],"nom": string
                  }
                  Update: {
                    "actif"?: boolean,"code"?: string,"devise"?: string,"langues"?: (string)[],"nom"?: string
                  }
                  Relationships: [
                    
                  ]
                },"produits": {
                  Row: {
                    "agrovoc_uri": string | null,"categorie": string,"code": string,"cree_le": string,"id": string,"maj_le": string,"nom": string,"parent_id": string | null,"perissable": boolean,"source_id": string | null,"speculation_code": string | null,"statut": string,"unite_defaut": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agrovoc_uri"?: string | null,"categorie": string,"code": string,"cree_le"?: string,"id"?: string,"maj_le"?: string,"nom": string,"parent_id"?: string | null,"perissable"?: boolean,"source_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"unite_defaut": string
                  }
                  Update: {
                    "agrovoc_uri"?: string | null,"categorie"?: string,"code"?: string,"cree_le"?: string,"id"?: string,"maj_le"?: string,"nom"?: string,"parent_id"?: string | null,"perissable"?: boolean,"source_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"unite_defaut"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produits_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produits_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produits_unite_defaut_fkey"
      columns: ["unite_defaut"]
isOneToOne: false
      referencedRelation: "unites"
      referencedColumns: ["code"]
    }
                  ]
                },"profil_pluriannuel": {
                  Row: {
                    "annee": number,"created_at": string,"date_source": string,"grandeur": string,"id": string,"notes": string | null,"source": string,"speculation_code": string,"statut": string,"updated_at": string,"valeur": number,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "annee": number,"created_at"?: string,"date_source": string,"grandeur": string,"id"?: string,"notes"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"updated_at"?: string,"valeur": number,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "annee"?: number,"created_at"?: string,"date_source"?: string,"grandeur"?: string,"id"?: string,"notes"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"updated_at"?: string,"valeur"?: number,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profil_pluriannuel_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"profils_speculation": {
                  Row: {
                    "annees_plein_regime": number | null,"created_at": string,"date_source": string,"id": string,"mois_improductifs": number | null,"notes": string | null,"source": string,"speculation_code": string,"statut": string,"type_profil": string,"updated_at": string,"valide_le": string | null,"valide_par": string | null,"variante": string
                  }
                  ComputedFields: never
                  Insert: {
                    "annees_plein_regime"?: number | null,"created_at"?: string,"date_source": string,"id"?: string,"mois_improductifs"?: number | null,"notes"?: string | null,"source": string,"speculation_code": string,"statut"?: string,"type_profil": string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"variante": string
                  }
                  Update: {
                    "annees_plein_regime"?: number | null,"created_at"?: string,"date_source"?: string,"id"?: string,"mois_improductifs"?: number | null,"notes"?: string | null,"source"?: string,"speculation_code"?: string,"statut"?: string,"type_profil"?: string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"variante"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profils_speculation_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"questions_terrain": {
                  Row: {
                    "cle": string,"created_at": string,"libelle": string,"ordre": number,"reponses": NonNullable<Json>,"secteurs": (string)[],"source": string | null,"sous_titre": string | null,"statut": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"created_at"?: string,"libelle": string,"ordre"?: number,"reponses"?: NonNullable<Json>,"secteurs"?: (string)[],"source"?: string | null,"sous_titre"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cle"?: string,"created_at"?: string,"libelle"?: string,"ordre"?: number,"reponses"?: NonNullable<Json>,"secteurs"?: (string)[],"source"?: string | null,"sous_titre"?: string | null,"statut"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recette_lignes": {
                  Row: {
                    "id": string,"produit_id": string | null,"quantite": number,"recette_id": string,"role": string,"unite": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"produit_id"?: string | null,"quantite": number,"recette_id": string,"role": string,"unite": string
                  }
                  Update: {
                    "id"?: string,"produit_id"?: string | null,"quantite"?: number,"recette_id"?: string,"role"?: string,"unite"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recette_lignes_produit_id_fkey"
      columns: ["produit_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recette_lignes_recette_id_fkey"
      columns: ["recette_id"]
isOneToOne: false
      referencedRelation: "recettes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recette_lignes_unite_fkey"
      columns: ["unite"]
isOneToOne: false
      referencedRelation: "unites"
      referencedColumns: ["code"]
    }
                  ]
                },"recettes": {
                  Row: {
                    "code": string,"cree_le": string,"duree_heures": number | null,"id": string,"nom": string,"source_id": string | null,"speculation_code": string | null,"statut": string,"travail_jours_homme": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"cree_le"?: string,"duree_heures"?: number | null,"id"?: string,"nom": string,"source_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"travail_jours_homme"?: number | null
                  }
                  Update: {
                    "code"?: string,"cree_le"?: string,"duree_heures"?: number | null,"id"?: string,"nom"?: string,"source_id"?: string | null,"speculation_code"?: string | null,"statut"?: string,"travail_jours_homme"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recettes_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"regles_ajustement": {
                  Row: {
                    "cible_modele_id": string | null,"cible_sens": string | null,"cible_type": string | null,"cle_question": string,"coefficient": number | null,"created_at": string,"description": string | null,"effet": string,"id": string,"ligne": Json | null,"source": string | null,"speculation_code": string | null,"statut": string,"updated_at": string,"valeur": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cible_modele_id"?: string | null,"cible_sens"?: string | null,"cible_type"?: string | null,"cle_question": string,"coefficient"?: number | null,"created_at"?: string,"description"?: string | null,"effet": string,"id"?: string,"ligne"?: Json | null,"source"?: string | null,"speculation_code"?: string | null,"statut"?: string,"updated_at"?: string,"valeur": string
                  }
                  Update: {
                    "cible_modele_id"?: string | null,"cible_sens"?: string | null,"cible_type"?: string | null,"cle_question"?: string,"coefficient"?: number | null,"created_at"?: string,"description"?: string | null,"effet"?: string,"id"?: string,"ligne"?: Json | null,"source"?: string | null,"speculation_code"?: string | null,"statut"?: string,"updated_at"?: string,"valeur"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "regles_ajustement_cle_question_fkey"
      columns: ["cle_question"]
isOneToOne: false
      referencedRelation: "questions_terrain"
      referencedColumns: ["cle"]
    },{
      foreignKeyName: "regles_ajustement_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"regles_financeurs": {
                  Row: {
                    "apport_minimum": number | null,"created_at": string,"differe_max_mois": number | null,"duree_inclut_differe": boolean,"duree_max_mois": number | null,"format_dossier": string | null,"id": string,"libelle": string,"notes": string | null,"organisme": string,"pays": string | null,"pieces_exigees": (string)[],"produit": string,"source": string | null,"statut": string,"taux_indicatif": number | null,"taxes": NonNullable<Json>,"updated_at": string,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "apport_minimum"?: number | null,"created_at"?: string,"differe_max_mois"?: number | null,"duree_inclut_differe"?: boolean,"duree_max_mois"?: number | null,"format_dossier"?: string | null,"id"?: string,"libelle": string,"notes"?: string | null,"organisme": string,"pays"?: string | null,"pieces_exigees"?: (string)[],"produit": string,"source"?: string | null,"statut"?: string,"taux_indicatif"?: number | null,"taxes"?: NonNullable<Json>,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "apport_minimum"?: number | null,"created_at"?: string,"differe_max_mois"?: number | null,"duree_inclut_differe"?: boolean,"duree_max_mois"?: number | null,"format_dossier"?: string | null,"id"?: string,"libelle"?: string,"notes"?: string | null,"organisme"?: string,"pays"?: string | null,"pieces_exigees"?: (string)[],"produit"?: string,"source"?: string | null,"statut"?: string,"taux_indicatif"?: number | null,"taxes"?: NonNullable<Json>,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"seuils_controles": {
                  Row: {
                    "code": string,"created_at": string,"date_source": string,"id": string,"notes": string | null,"pays": string | null,"source": string,"speculation_code": string | null,"statut": string,"updated_at": string,"valeur": number,"valide_le": string | null,"valide_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"date_source": string,"id"?: string,"notes"?: string | null,"pays"?: string | null,"source": string,"speculation_code"?: string | null,"statut"?: string,"updated_at"?: string,"valeur": number,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"date_source"?: string,"id"?: string,"notes"?: string | null,"pays"?: string | null,"source"?: string,"speculation_code"?: string | null,"statut"?: string,"updated_at"?: string,"valeur"?: number,"valide_le"?: string | null,"valide_par"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "seuils_controles_speculation_code_fkey"
      columns: ["speculation_code"]
isOneToOne: false
      referencedRelation: "speculations"
      referencedColumns: ["code"]
    }
                  ]
                },"sources": {
                  Row: {
                    "code": string,"cree_le": string,"id": string,"licence": string | null,"mention": string | null,"nom": string,"note": string | null,"url": string | null,"usage_commercial": boolean | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"cree_le"?: string,"id"?: string,"licence"?: string | null,"mention"?: string | null,"nom": string,"note"?: string | null,"url"?: string | null,"usage_commercial"?: boolean | null
                  }
                  Update: {
                    "code"?: string,"cree_le"?: string,"id"?: string,"licence"?: string | null,"mention"?: string | null,"nom"?: string,"note"?: string | null,"url"?: string | null,"usage_commercial"?: boolean | null
                  }
                  Relationships: [
                    
                  ]
                },"speculations": {
                  Row: {
                    "code": string,"created_at": string,"cycles_par_an": number,"duree_cycle_jours": number | null,"nom": string,"secteur": string,"source": string | null,"sous_secteur": string | null,"statut": string,"unite_echelle": string,"updated_at": string,"valide_le": string | null,"valide_par": string | null,"zones": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"cycles_par_an"?: number,"duree_cycle_jours"?: number | null,"nom": string,"secteur": string,"source"?: string | null,"sous_secteur"?: string | null,"statut"?: string,"unite_echelle": string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"zones"?: (string)[]
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"cycles_par_an"?: number,"duree_cycle_jours"?: number | null,"nom"?: string,"secteur"?: string,"source"?: string | null,"sous_secteur"?: string | null,"statut"?: string,"unite_echelle"?: string,"updated_at"?: string,"valide_le"?: string | null,"valide_par"?: string | null,"zones"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"types_operation": {
                  Row: {
                    "code": string,"famille": string,"libelle": string,"ordre": number,"sens_stock": number,"sens_tresorerie": number,"types_activite": (string)[] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"famille": string,"libelle": string,"ordre"?: number,"sens_stock"?: number,"sens_tresorerie"?: number,"types_activite"?: (string)[] | null
                  }
                  Update: {
                    "code"?: string,"famille"?: string,"libelle"?: string,"ordre"?: number,"sens_stock"?: number,"sens_tresorerie"?: number,"types_activite"?: (string)[] | null
                  }
                  Relationships: [
                    
                  ]
                },"unites": {
                  Row: {
                    "code": string,"facteur_base": number,"grandeur": string,"libelle": string,"unite_base": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"facteur_base"?: number,"grandeur": string,"libelle": string,"unite_base": string
                  }
                  Update: {
                    "code"?: string,"facteur_base"?: number,"grandeur"?: string,"libelle"?: string,"unite_base"?: string
                  }
                  Relationships: [
                    
                  ]
                },"versions": {
                  Row: {
                    "code": string,"id": number,"note": string | null,"publiee_le": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"id"?: number,"note"?: string | null,"publiee_le"?: string
                  }
                  Update: {
                    "code"?: string,"id"?: number,"note"?: string | null,"publiee_le"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"socle": {
          Tables: {
            "drapeaux": {
                  Row: {
                    "actif": boolean,"cle": string,"maj_le": string,"note": string | null,"pays": (string)[] | null,"roles": (string)[] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"cle": string,"maj_le"?: string,"note"?: string | null,"pays"?: (string)[] | null,"roles"?: (string)[] | null
                  }
                  Update: {
                    "actif"?: boolean,"cle"?: string,"maj_le"?: string,"note"?: string | null,"pays"?: (string)[] | null,"roles"?: (string)[] | null
                  }
                  Relationships: [
                    
                  ]
                },"evenements": {
                  Row: {
                    "auteur": string | null,"cree_le": string,"donnees": NonNullable<Json>,"entreprise_id": string | null,"erreur": string | null,"essais": number,"id": number,"objet_id": string | null,"objet_type": string | null,"traite_le": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auteur"?: string | null,"cree_le"?: string,"donnees"?: NonNullable<Json>,"entreprise_id"?: string | null,"erreur"?: string | null,"essais"?: number,"id"?: number,"objet_id"?: string | null,"objet_type"?: string | null,"traite_le"?: string | null,"type": string
                  }
                  Update: {
                    "auteur"?: string | null,"cree_le"?: string,"donnees"?: NonNullable<Json>,"entreprise_id"?: string | null,"erreur"?: string | null,"essais"?: number,"id"?: number,"objet_id"?: string | null,"objet_type"?: string | null,"traite_le"?: string | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"journal_audit": {
                  Row: {
                    "apres": Json | null,"auteur": string | null,"avant": Json | null,"entreprise_id": string | null,"id": number,"le": string,"ligne_id": string | null,"operation": string,"table_nom": string
                  }
                  ComputedFields: never
                  Insert: {
                    "apres"?: Json | null,"auteur"?: string | null,"avant"?: Json | null,"entreprise_id"?: string | null,"id"?: number,"le"?: string,"ligne_id"?: string | null,"operation": string,"table_nom": string
                  }
                  Update: {
                    "apres"?: Json | null,"auteur"?: string | null,"avant"?: Json | null,"entreprise_id"?: string | null,"id"?: number,"le"?: string,"ligne_id"?: string | null,"operation"?: string,"table_nom"?: string
                  }
                  Relationships: [
                    
                  ]
                },"parametres": {
                  Row: {
                    "cle": string,"maj_le": string,"note": string | null,"valeur": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"maj_le"?: string,"note"?: string | null,"valeur": NonNullable<Json>
                  }
                  Update: {
                    "cle"?: string,"maj_le"?: string,"note"?: string | null,"valeur"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "parametre_entier":
{ Args: { "p_cle": string,"p_defaut": number }; Returns: number
                           },
"publier":
{ Args: { "p_donnees"?: Json,"p_entreprise": string,"p_objet_id": string,"p_objet_type": string,"p_type": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"terrain": {
          Tables: {
            "alertes": {
                  Row: {
                    "cle": string,"conseil": string | null,"declenchee_le": string,"donnees": NonNullable<Json>,"entreprise_id": string,"grandeur": string | null,"gravite": string,"id": string,"message": string,"origine": string,"regle_id": string | null,"site_id": string | null,"statut": string,"titre": string,"traitee_le": string | null,"traitee_par": string | null,"valeur": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cle": string,"conseil"?: string | null,"declenchee_le"?: string,"donnees"?: NonNullable<Json>,"entreprise_id": string,"grandeur"?: string | null,"gravite": string,"id"?: string,"message": string,"origine": string,"regle_id"?: string | null,"site_id"?: string | null,"statut"?: string,"titre": string,"traitee_le"?: string | null,"traitee_par"?: string | null,"valeur"?: number | null
                  }
                  Update: {
                    "cle"?: string,"conseil"?: string | null,"declenchee_le"?: string,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"grandeur"?: string | null,"gravite"?: string,"id"?: string,"message"?: string,"origine"?: string,"regle_id"?: string | null,"site_id"?: string | null,"statut"?: string,"titre"?: string,"traitee_le"?: string | null,"traitee_par"?: string | null,"valeur"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "alertes_regle_id_fkey"
      columns: ["regle_id"]
isOneToOne: false
      referencedRelation: "regles"
      referencedColumns: ["id"]
    }
                  ]
                },"appareils": {
                  Row: {
                    "batterie_pct": number | null,"created_at": string,"cree_par": string | null,"derniere_mesure_le": string | null,"entreprise_id": string,"etat": string,"grandeurs": (string)[],"id": string,"identifiant_externe": string | null,"nom": string,"note": string | null,"protocole": string,"silence_max_heures": number,"site_id": string,"type": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batterie_pct"?: number | null,"created_at"?: string,"cree_par"?: string | null,"derniere_mesure_le"?: string | null,"entreprise_id": string,"etat"?: string,"grandeurs"?: (string)[],"id"?: string,"identifiant_externe"?: string | null,"nom": string,"note"?: string | null,"protocole"?: string,"silence_max_heures"?: number,"site_id": string,"type": string,"updated_at"?: string
                  }
                  Update: {
                    "batterie_pct"?: number | null,"created_at"?: string,"cree_par"?: string | null,"derniere_mesure_le"?: string | null,"entreprise_id"?: string,"etat"?: string,"grandeurs"?: (string)[],"id"?: string,"identifiant_externe"?: string | null,"nom"?: string,"note"?: string | null,"protocole"?: string,"silence_max_heures"?: number,"site_id"?: string,"type"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"demandes_calcul": {
                  Row: {
                    "created_at": string,"demandee_par": string | null,"entreprise_id": string,"erreur": string | null,"id": string,"parametres": NonNullable<Json>,"resultat": Json | null,"site_id": string | null,"statut": string,"terminee_le": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"demandee_par"?: string | null,"entreprise_id": string,"erreur"?: string | null,"id"?: string,"parametres"?: NonNullable<Json>,"resultat"?: Json | null,"site_id"?: string | null,"statut"?: string,"terminee_le"?: string | null,"type": string
                  }
                  Update: {
                    "created_at"?: string,"demandee_par"?: string | null,"entreprise_id"?: string,"erreur"?: string | null,"id"?: string,"parametres"?: NonNullable<Json>,"resultat"?: Json | null,"site_id"?: string | null,"statut"?: string,"terminee_le"?: string | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fiches_site": {
                  Row: {
                    "calculee_le": string,"climat": NonNullable<Json>,"entreprise_id": string,"resume": string | null,"site_id": string,"sol": NonNullable<Json>,"sources": NonNullable<Json>,"vegetation": NonNullable<Json>,"version_calcul": string
                  }
                  ComputedFields: never
                  Insert: {
                    "calculee_le"?: string,"climat"?: NonNullable<Json>,"entreprise_id": string,"resume"?: string | null,"site_id": string,"sol"?: NonNullable<Json>,"sources"?: NonNullable<Json>,"vegetation"?: NonNullable<Json>,"version_calcul": string
                  }
                  Update: {
                    "calculee_le"?: string,"climat"?: NonNullable<Json>,"entreprise_id"?: string,"resume"?: string | null,"site_id"?: string,"sol"?: NonNullable<Json>,"sources"?: NonNullable<Json>,"vegetation"?: NonNullable<Json>,"version_calcul"?: string
                  }
                  Relationships: [
                    
                  ]
                },"imageries": {
                  Row: {
                    "chemin": string,"created_at": string,"cree_par": string | null,"emprise": unknown,"entreprise_id": string,"id": string,"indices": NonNullable<Json>,"prise_le": string,"resolution_m": number | null,"site_id": string,"source": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chemin": string,"created_at"?: string,"cree_par"?: string | null,"emprise"?: unknown,"entreprise_id": string,"id"?: string,"indices"?: NonNullable<Json>,"prise_le": string,"resolution_m"?: number | null,"site_id": string,"source": string,"type": string
                  }
                  Update: {
                    "chemin"?: string,"created_at"?: string,"cree_par"?: string | null,"emprise"?: unknown,"entreprise_id"?: string,"id"?: string,"indices"?: NonNullable<Json>,"prise_le"?: string,"resolution_m"?: number | null,"site_id"?: string,"source"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"jetons_appareils": {
                  Row: {
                    "appareil_id": string,"cree_le": string,"empreinte": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appareil_id": string,"cree_le"?: string,"empreinte": string
                  }
                  Update: {
                    "appareil_id"?: string,"cree_le"?: string,"empreinte"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jetons_appareils_appareil_id_fkey"
      columns: ["appareil_id"]
isOneToOne: true
      referencedRelation: "appareils"
      referencedColumns: ["id"]
    }
                  ]
                },"observations": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_201501_201601": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_201601_201701": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_201701_201801": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_201801_201901": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_201901_202001": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202001_202101": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202101_202201": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202201_202301": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202301_202401": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202401_202501": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202501_202601": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202601_202602": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202602_202603": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202603_202604": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202604_202605": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202605_202606": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202606_202607": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202607_202608": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202608_202609": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202609_202610": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202610_202611": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202611_202612": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202612_202701": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202701_202702": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202702_202703": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202703_202704": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202704_202705": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202705_202706": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202706_202707": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202707_202708": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202708_202709": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202709_202710": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202710_202711": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202711_202712": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202712_202801": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202801_202802": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202802_202803": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202803_202804": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202804_202805": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202805_202806": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202806_202807": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202807_202808": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202808_202809": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202809_202810": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202810_202811": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202811_202812": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_202812_202901": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"observations_defaut": {
                  Row: {
                    "created_at": string,"cycle_id": string | null,"donnees": NonNullable<Json>,"entreprise_id": string,"fiabilite": number | null,"grandeur": string,"id": string,"media_chemin": string | null,"observe_le": string,"saisi_par": string | null,"site_id": string,"source": string,"source_ref": string | null,"statut": string,"unite": string | null,"valeur": number | null,"valeur_texte": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id": string,"fiabilite"?: number | null,"grandeur": string,"id"?: string,"media_chemin"?: string | null,"observe_le": string,"saisi_par"?: string | null,"site_id": string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"cycle_id"?: string | null,"donnees"?: NonNullable<Json>,"entreprise_id"?: string,"fiabilite"?: number | null,"grandeur"?: string,"id"?: string,"media_chemin"?: string | null,"observe_le"?: string,"saisi_par"?: string | null,"site_id"?: string,"source"?: string,"source_ref"?: string | null,"statut"?: string,"unite"?: string | null,"valeur"?: number | null,"valeur_texte"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"regles": {
                  Row: {
                    "active": boolean,"agregat": string,"conseil": string | null,"created_at": string,"cree_par": string | null,"entreprise_id": string,"fenetre_heures": number,"grandeur": string,"gravite": string,"id": string,"message": string,"modele_code": string | null,"nom": string,"operateur": string,"seuil": number,"site_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"agregat"?: string,"conseil"?: string | null,"created_at"?: string,"cree_par"?: string | null,"entreprise_id": string,"fenetre_heures"?: number,"grandeur": string,"gravite"?: string,"id"?: string,"message": string,"modele_code"?: string | null,"nom": string,"operateur": string,"seuil": number,"site_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"agregat"?: string,"conseil"?: string | null,"created_at"?: string,"cree_par"?: string | null,"entreprise_id"?: string,"fenetre_heures"?: number,"grandeur"?: string,"gravite"?: string,"id"?: string,"message"?: string,"modele_code"?: string | null,"nom"?: string,"operateur"?: string,"seuil"?: number,"site_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rendements_site": {
                  Row: {
                    "annees": NonNullable<Json>,"calcule_le": string,"entreprise_id": string,"irrigue": boolean,"modele": string,"mois_semis": number,"p10_kg_ha": number,"p50_kg_ha": number,"p90_kg_ha": number,"site_id": string,"sources": NonNullable<Json>,"speculation_code": string,"version_calcul": string
                  }
                  ComputedFields: never
                  Insert: {
                    "annees"?: NonNullable<Json>,"calcule_le"?: string,"entreprise_id": string,"irrigue"?: boolean,"modele": string,"mois_semis": number,"p10_kg_ha": number,"p50_kg_ha": number,"p90_kg_ha": number,"site_id": string,"sources"?: NonNullable<Json>,"speculation_code": string,"version_calcul": string
                  }
                  Update: {
                    "annees"?: NonNullable<Json>,"calcule_le"?: string,"entreprise_id"?: string,"irrigue"?: boolean,"modele"?: string,"mois_semis"?: number,"p10_kg_ha"?: number,"p50_kg_ha"?: number,"p90_kg_ha"?: number,"site_id"?: string,"sources"?: NonNullable<Json>,"speculation_code"?: string,"version_calcul"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "appareils_muets":
{ Args: Record<PropertyKey, never>; Returns: {
              "appareil_id": string,"derniere_mesure_le": string,"entreprise_id": string,"nom": string,"site_id": string
            }[]
                           },
"creer_jeton_appareil":
{ Args: { "p_appareil": string }; Returns: string
                           },
"creer_partition":
{ Args: { "p_debut": string,"p_fin": string }; Returns: string
                           },
"enregistrer_observations":
{ Args: { "p_lignes": Json,"p_site": string }; Returns: number
                           },
"entreprise_du_chemin":
{ Args: { "p_chemin": string }; Returns: string
                           },
"ingerer_mesures":
{ Args: { "p_batterie"?: number,"p_jeton": string,"p_mesures": Json }; Returns: Json
                           },
"preparer_partitions":
{ Args: { "p_mois"?: number }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "compte": {
          Enums: {
            
          }
        },"conseil": {
          Enums: {
            
          }
        },"exploitation": {
          Enums: {
            
          }
        },"ia": {
          Enums: {
            
          }
        },"ops": {
          Enums: {
            
          }
        },"org": {
          Enums: {
            
          }
        },"plan": {
          Enums: {
            
          }
        },"prix": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        },"ref": {
          Enums: {
            
          }
        },"socle": {
          Enums: {
            
          }
        },"terrain": {
          Enums: {
            
          }
        }
} as const
