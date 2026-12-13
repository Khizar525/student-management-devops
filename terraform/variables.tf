variable "network_name" {
  description = "Name of the Docker bridge network shared by the app and database."
  type        = string
  default     = "student-management-net"
}

variable "volume_name" {
  description = "Name of the persistent Docker volume used by PostgreSQL."
  type        = string
  default     = "student-management-db-data"
}
