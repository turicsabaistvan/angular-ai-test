variable "hcloud_token" {
  type      = string
  sensitive = true
}

variable "cloudflare_api_token" {
  type      = string
  sensitive = true
}

variable "cloudflare_zone_id" {
  type      = string
  sensitive = true
}

variable "ssh_private_key" {
  type      = string
  sensitive = true
}

variable "domain_name" {
  type    = string
  default = "nextjs-ai-template.turicsaba.hu"
}

variable "dns_record_name" {
  type    = string
  default = "nextjs-ai-template"
}

variable "ghcr_user" {
  type    = string
  default = "turicsabaistvan"
}

variable "ghcr_token" {
  type      = string
  sensitive = true
  default   = ""
}

variable "image_url" {
  type    = string
  default = "ghcr.io/turicsabaistvan/nextjs-ai-test:latest"
}

variable "server_name" {
  type    = string
  default = "nextjs-ai-hetzner"
}

variable "server_type" {
  type    = string
  default = "cx23"
}

variable "location" {
  type    = string
  default = "fsn1"
}

variable "image" {
  type    = string
  default = "debian-12"
}
