terraform {
  required_version = ">= 1.5.0"

  required_providers {
    supabase = {
      source  = "supabase/supabase"
      version = "~> 1.0"
    }
  }
}

variable "supabase_access_token" {
  type        = string
  description = "Supabase Access Token"
  sensitive   = true
}

variable "supabase_organization_id" {
  type        = string
  description = "Supabase Organization ID"
}

variable "supabase_database_password" {
  type        = string
  description = "Database Password for Supabase"
  sensitive   = true
}

provider "supabase" {
  access_token = var.supabase_access_token
}

resource "supabase_project" "cultiso_backend" {
  organization_id   = var.supabase_organization_id
  name              = "cultiso"
  database_password = var.supabase_database_password
  region            = "eu-west-1"
}
