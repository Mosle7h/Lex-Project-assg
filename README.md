# Running locally

## First time setup

- Copy `backend/example.env` into `backend/.env` and fill out the values

- For easier development, you must have Docker installed. If not, you can run the commands below. You may need `sudo` for the second line:

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
```

## Running the services

Run `docker compose -f docker-compose.dev.yml up -d --build`. This will build the services (images) and run them (containers) along with the database needed. You can access the frontend via http://localhost:3000, and the backend via http://localhost:8000/docs.

To stop the containers, you can run `docker compose -f docker-compose.yml stop`. You can remove the containers by using `down` instead of `stop` in the previous command, but note that this would permanently remove any data you have in the database.

## Adding users

- Enter your **running** service `docker exec -it aralects-curriculum-platform-dev-backend-1 bash`
- Run this command inisde the container to create a user `python create_user.py --name Admin --email admin@aralects.com --password password` (you can replace any of these values as you want)
- You can exit the container with Ctrl + D or by typing `exit` and press Enter

# Contributing

Always commit in your own branch. When a feature is ready, create a PR for reviewing. Never commit to `main` directly.

To work on the backend, see [backend readme](./backend/README.md)
To work on the frontend, see [frontend readme](./frontend/README.md)

# Appendix

Manually Applying DB migrations inside the docker container (generally not needed):

```bash
$ alembic upgrade head
```

Displaying and following container logs:

```bash
$ docker logs aralects-core-ai-prod-backend-1 --follow
```

Cleaning up docker cache: `docker builder prune --force` or `docker image prune --force` or `docker system prune --force`
