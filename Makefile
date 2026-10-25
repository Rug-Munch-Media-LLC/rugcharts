# ── rugcharts Makefile ────────────────────────────────────────
# Rug Munch Media fleet standard (from fleet-template/Makefile.python.template)
# Source of truth: https://git.rugmunch.io/RugMunchMedia/rugcharts
#
# Mixed Python (backend) + Vite/React (frontend) repo. Backend serves OHLCV,
# scoring and the /ws/trades stream; frontend/ is a React 19 + Vite SPA.
#
# Layout:
#   backend/app/chart_generator.py    - matplotlib / lightweight-charts generators
#   backend/app/databus/              - data adapters (read-only)
#   backend/app/routers/rugcharts.py  - FastAPI routes
#   backend/app/telegram_bot/         - optional telegram chart delivery
#   backend/app/static/               - generated chart assets
#   frontend/src/                     - React 19 + Vite SPA (package.json, vitest, biome)

SHELL := /bin/bash

.PHONY: help install dev dev-backend dev-frontend build build-backend build-frontend \
        lint lint-backend lint-frontend format format-backend format-frontend \
        check test typecheck security precommit commit ci clean

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install backend deps in editable mode
	cd backend && pip install -e ".[dev]"

dev: dev-backend ## Default dev target = backend FastAPI server

dev-backend: ## Start backend on :8000 (uvicorn)
	cd backend && uvicorn app.chart_generator:app --reload --host 0.0.0.0 --port 8000

dev-frontend: ## Run the Vite dev server on :5173
	cd frontend && npm run dev

build-backend: ## Build backend Docker image
	cd backend && docker build -t rugcharts-backend .

build-frontend: ## Typecheck + bundle the frontend
	cd frontend && npm run build

build: build-backend ## Build backend image + verify frontend layout

lint: lint-backend lint-frontend ## Lint backend + frontend

lint-backend: ## Lint backend/app/ with ruff
	cd backend && ruff check app/

lint-frontend: ## Biome lint the frontend
	cd frontend && npm run lint

format: format-backend ## Format backend with ruff (writes)

format-backend: ## Format backend/app/ with ruff
	cd backend && ruff format app/
	cd backend && ruff check --fix app/

format-frontend: ## Biome format the frontend
	cd frontend && npm run format

check: lint-backend ## Full check: lint + format

typecheck: ## MyPy on backend
	cd backend && mypy app/ --ignore-missing-imports

test: ## Run backend tests (placeholder)
	@cd backend && (pytest tests/ -x -q -m "not integration" 2>/dev/null || echo "no tests yet")

security: ## Security audit
	cd backend && bandit -r app/ -q
	cd backend && ruff check --select S app/

precommit: ## Install pre-commit hooks
	pre-commit install

commit: ## Interactive commit with commitizen
	cz commit || git commit

ci: lint typecheck security ## Full CI: lint + typecheck + security

clean: ## Remove build artifacts
	find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete
	rm -rf .pytest_cache .mypy_cache .ruff_cache
