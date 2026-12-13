# Student Management System — DevOps Assignment 2

A small FastAPI + PostgreSQL CRUD application packaged with Docker and deployed through Docker Compose. The repository demonstrates Git branching, GitHub Actions CI, automated tests, Docker, Terraform-managed local infrastructure, and Ansible configuration management.

> **Academic note:** Run the commands on your own machine, make your own GitHub repository, and capture screenshots of your actual successful runs. Do not submit screenshots or execution results you have not personally produced. Replace the local demo password before using this outside a disposable learning environment.

## 1. Architecture

```text
Browser
  |
  | http://localhost:8000
  v
FastAPI application container  ----->  PostgreSQL container
         |                                  |
         +---------- Docker bridge network-+
                                            |
                                     persistent volume

Git push / Pull Request
  |
  v
GitHub Actions: checkout -> install dependencies -> pytest -> docker build

Terraform: creates the Docker network and named PostgreSQL volume
Ansible: installs local Python dependencies and renders the Compose .env file
Docker Compose: starts the app and database containers
```

The application uses SQLAlchemy and PostgreSQL in Compose. It can also run locally with SQLite by leaving `DATABASE_URL` unset. The test suite uses an isolated in-memory SQLite database, so tests do not need a running PostgreSQL server.

## 2. Prerequisites

- Git and a GitHub account.
- Python 3.12 or newer.
- Docker Desktop (Windows/macOS) or Docker Engine + Docker Compose plugin (Linux/WSL2).
- Terraform 1.5 or newer.
- Ansible on Linux/WSL2. Ansible is not natively supported as a control-node installation on Windows; use WSL2 Ubuntu for this task.

**Recommended on Windows:** use one Ubuntu WSL2 terminal for Git, Terraform, Ansible, and Docker CLI, with Docker Desktop WSL integration enabled for that Ubuntu distribution. This keeps the tools pointed at the same Docker engine.

Check the tools:

```bash
git --version
python --version
docker --version
docker compose version
terraform version
ansible --version
```

## 3. Run the application locally (without Docker)

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux / macOS / WSL2: source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000` for the UI and `http://127.0.0.1:8000/docs` for the interactive API documentation. The local SQLite database is created as `students.db` when the application starts.

## 4. Task 1 — Git and GitHub source control

Create an empty GitHub repository named `student-management-devops` (do not initialize it with a README if you already have these files locally). From this project directory, run the following sequence. It creates `main`, `development`, and a feature branch, records meaningful commits, and merges the feature branch into `development`.

```bash
git init -b main
git add README.md .gitignore requirements.txt requirements-dev.txt .env.example
git commit -m "chore: initialize Student Management project"

git switch -c development
git add app/ tests/
git commit -m "feat: implement student CRUD API and web interface"

git switch -c feature/devops-automation
git add Dockerfile compose.yml .github/ terraform/ ansible/
git commit -m "build: add CI, Docker, Terraform and Ansible automation"

git switch development
git merge --no-ff feature/devops-automation -m "merge: integrate DevOps deployment workflow"

git switch main
git merge --no-ff development -m "release: publish Student Management DevOps stack"
```

Connect your own GitHub repository (replace the URL with your repository URL):

```bash
git remote add origin https://github.com/<YOUR-USERNAME>/student-management-devops.git
git push -u origin main
git push -u origin development
git push -u origin feature/devops-automation
```

For a visible feature-branch merge on GitHub, you can also open a Pull Request from `feature/devops-automation` into `development` instead of doing the local merge. Do one method, not both. Confirm the branches and commit history using:

```bash
git branch -a
git log --oneline --graph --decorate --all
```

## 5. Task 2 — GitHub Actions continuous integration

The workflow is `.github/workflows/ci.yml`. It runs on pushes to `main`, `development`, and `feature/**`, and on pull requests targeting `main` or `development`.

The job performs these stages:

1. Checks out the repository.
2. Sets up Python 3.12 and pip caching.
3. Installs application and test dependencies.
4. Runs `pytest`.
5. Builds the Docker image.

After pushing, open the repository's **Actions** tab and inspect the `Student Management CI` workflow. A green check should appear only after the job has passed.

## 6. Task 3 — Automated testing

Test cases live in `tests/test_students.py`. They cover:

- Creating a student.
- Listing saved students.
- Returning 404 for a missing student.
- Updating a student.
- Deleting a student.
- Rejecting a semester outside the allowed range.

Run the suite locally:

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -v
```

The tests override the application's database dependency and use an isolated in-memory SQLite database. A local PostgreSQL server is not required for the tests.

## 7. Task 4 — Docker image and Compose services

Build the image:

```bash
docker build -t student-management-app:local .
```

A standalone container can run with SQLite for a quick image check:

```bash
docker run --rm -p 8000:8000 student-management-app:local
```

For the full application + database stack, first provision the network and volume using Task 5, then run:

```bash
# Copy the example environment file and adjust the local values if needed.
cp .env.example .env
# PowerShell alternative: Copy-Item .env.example .env

docker compose up --build -d
docker compose ps
docker compose logs --tail=50 app db
```

Open `http://localhost:8000`. Stop containers with `docker compose down`. The PostgreSQL data volume is retained when containers are stopped.

The Compose file uses external network and volume resources so that Terraform owns those two infrastructure objects. This is intentional and prevents Compose and Terraform from both trying to manage the same resources.

## 8. Task 5 — Terraform infrastructure as code

The Terraform configuration is in `terraform/`. It declares two local Docker resources:

1. A Docker bridge network for communication between the application and PostgreSQL.
2. A named Docker volume to persist PostgreSQL data.

Run these commands from the `terraform` directory:

```bash
cd terraform
terraform init
terraform validate
terraform plan
terraform apply
terraform output
```

Type `yes` when Terraform asks for confirmation. The output names should match the defaults in `.env.example` and `ansible/playbook.yml`.

After you have finished the deployment demonstration, stop Compose before destroying the infrastructure:

```bash
cd ..
docker compose down
cd terraform
terraform destroy
```

Type `yes` when prompted. **Warning:** destroying the Terraform-managed volume deletes its PostgreSQL data. Only do this after taking your required screenshots and when you no longer need the demo data.

## 9. Task 6 — Ansible configuration management

The inventory is `ansible/inventory.ini`; the playbook is `ansible/playbook.yml`.

The playbook performs repeatable configuration tasks:

- Ensures an isolated local virtual-environment directory exists.
- Installs the Python application/test requirements into that environment.
- Renders the root `.env` file from an Ansible template.
- Validates the Docker Compose configuration.

Run from the project root on Linux/WSL2:

```bash
ansible-playbook -i ansible/inventory.ini ansible/playbook.yml
ansible-playbook -i ansible/inventory.ini ansible/playbook.yml
```

Run it twice. On the second run, the directory, packages, and unchanged template should report `ok` rather than being changed again. That is the idempotency demonstration. The Compose validation task is deliberately read-only (`changed_when: false`).

If the pip task reports that `venv` is unavailable on Ubuntu/WSL2, install the OS package first:

```bash
sudo apt update
sudo apt install -y python3-venv
```

## 10. Task 7 — Deployment and update demonstration

After Terraform has provisioned the network/volume and the `.env` file exists:

```bash
docker compose up --build -d
docker compose ps
```

Open `http://localhost:8000` and demonstrate all four required operations:

1. Add a student.
2. View the student in the table.
3. Edit the student's department or semester and save.
4. Delete the student.

To demonstrate an updated application version, make a small visible UI change (for example, edit the subtitle in `app/static/index.html`), then run:

```bash
git add app/static/index.html
git commit -m "feat: update Student Management dashboard text"
docker compose up --build -d
docker compose ps
```

Refresh the browser and capture the updated UI. The database volume remains attached, so the student records should persist across an application rebuild.

## 11. API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Container health check |
| POST | `/api/students` | Add a student |
| GET | `/api/students` | List all students |
| GET | `/api/students/{id}` | Get one student |
| PUT | `/api/students/{id}` | Update a student |
| DELETE | `/api/students/{id}` | Delete a student |
| GET | `/docs` | Interactive Swagger documentation |

Student fields: `name`, `email`, `department`, and `semester` (1–8). Email addresses must be unique.

## 12. Submission screenshot checklist

Capture your own screenshots after each command succeeds. Keep the editable files in the GitHub repository; the screenshots are supporting evidence, not a replacement for source code.

Store local screenshot images and archives in `submission-evidence/`. This folder is intentionally excluded from Git so submission evidence stays separate from the source repository.

| Assignment task | Suggested evidence |
|---|---|
| 1. Git/GitHub | Repository page, branch list, commit graph, feature-branch merge |
| 2. GitHub Actions | Successful workflow run showing test and image-build steps |
| 3. Testing | Terminal output showing all pytest cases passing |
| 4. Docker | `docker images`, `docker compose ps`, running app in browser |
| 5. Terraform | `init`, `validate`, `plan`, `apply`, `output`, and `destroy` outputs |
| 6. Ansible | First playbook run and second run showing no unnecessary changes |
| 7. Deployment | Browser evidence for add, list, update, delete, and the updated UI version |

## 13. Troubleshooting

**Port 8000 is already in use:** set `APP_PORT=8001` in `.env` and reopen `http://localhost:8001`.

**Terraform cannot connect to Docker:** make sure Docker Desktop / Docker Engine is running, then retry `terraform init` and `terraform plan`.

**Compose says the external network or volume does not exist:** run `terraform apply` from `terraform/` first. Check that `DOCKER_NETWORK_NAME` and `POSTGRES_VOLUME_NAME` match the Terraform variable defaults.

**Ansible is not recognized on Windows:** run the playbook from an Ubuntu WSL2 terminal, not native PowerShell.

**Database credentials were changed:** keep `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, and `DATABASE_URL` consistent in `.env`.

---

## Portfolio description

**Student Management DevOps Pipeline** — Built a containerized FastAPI and PostgreSQL CRUD application and automated its quality and delivery workflow using GitHub Actions, Docker Compose, Terraform, and Ansible. Implemented automated API tests, local infrastructure provisioning, repeatable configuration management, and an update-and-redeploy workflow.

Only claim the technologies and tasks you have actually executed and can demonstrate.
