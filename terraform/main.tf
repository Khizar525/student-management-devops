resource "docker_network" "application_network" {
  name   = var.network_name
  driver = "bridge"
}

resource "docker_volume" "postgres_data" {
  name = var.volume_name
}
