output "docker_network_name" {
  description = "Docker network provisioned for this application."
  value       = docker_network.application_network.name
}

output "postgres_volume_name" {
  description = "Persistent volume provisioned for PostgreSQL data."
  value       = docker_volume.postgres_data.name
}
