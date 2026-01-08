# Technical Assignment: Implement Lexicon Project

## Overview

You will be adding a new feature to an existing annotation platform used internally at Aralects. The platform currently supports several project types (Concept Projects, Function Projects, Phrase Projects, Sentence Projects). Your task is to implement a new project type called **Lexicon Project**.

**Time expectation**: This assignment should take approximately **4 hours**. We strongly encourage you to use AI-assisted coding tools (Claude, Cursor, Copilot, etc.) to help you work efficiently. The goal is not to test your ability to write everything from scratch, but rather to evaluate how effectively you can:
- Use AI tools to navigate and understand an unfamiliar codebase
- Direct AI to follow existing patterns and conventions
- Validate and test the generated code
- Deliver a working feature

> **Tip**: When using AI assistance, instruct it to examine the existing project types (especially `PhraseProject` as a simpler example) and follow the same patterns. Have the AI explain what the code does before making changes.

---

## Setup Instructions

1. Clone this repository
2. Create a new branch for your work
3. Copy `backend/example.env` to `backend/.env` and fill in the required values:
   - `OPENAI_API_KEY`: Use a dummy value like `sk-dummy` (not needed for this assignment, but required for startup)
   - `JWT_SECRET_KEY`: Generate with `openssl rand -hex 32`
4. Run the services: `docker compose -f docker-compose.dev.yml up -d --build`
5. Create a test user:
   ```bash
   docker exec -it aralects-curriculum-platform-dev-backend-1 bash
   python create_user.py --name "Test User" --email test@test.com --password testpassword
   exit
   ```
6. Access the application:
   - Frontend: http://localhost:3000
   - Backend API docs: http://localhost:8000/docs

---

## Task Description

### Part 1: Implement Lexicon Project Backend & Frontend

Create a new project type called **Lexicon Project** with the following hierarchy:

```
Lexicon Project
└── Root (top-level entries, shown in sidebar)
    └── Lexeme (shown as pills/tabs at the top of the detail view)
        └── Inflection (the detailed entries under each lexeme)
```

**Domain explanation**:
- A **Root** is a linguistic root (e.g., "k-t-b" for words related to writing in Arabic)
- A **Lexeme** is a dictionary entry under that root (e.g., "kitāb" meaning "book", "kātib" meaning "writer")
- An **Inflection** is a specific form of the lexeme (e.g., plural "kutub", feminine "kātiba")

**Fields for each entity**:

| Entity | Fields |
|--------|--------|
| LexiconProject | name, organization_id (standard project fields) |
| Root | root (string identifier), project_id |
| Lexeme | lemma, pos (part of speech), gloss, gloss_msa, root_id |
| Inflection | form, analysis, features, pronunciation, lexeme_id |

> **Hint**: Look at how `PhraseProject` is implemented as a simpler reference. The `ConceptProject` and `FunctionProject` are more complex examples with versioning that you can also study.

**Requirements**:
- Backend: Models, schemas, repositories, services, and API routers following existing patterns
- Frontend:
  - Project listing page at `/lexicon-projects`
  - Project detail page for viewing/editing Roots, Lexemes, and Inflections
  - CRUD operations for all entities

### Part 2: Implement Maknuune Import

Add functionality to import data from the Maknuune Palestinian Arabic dictionary.

1. Download the Maknuune TSV from: https://sites.google.com/nyu.edu/palestine-lexicon/download

2. Implement an import feature (similar to how other project types handle imports) that:
   - Accepts a TSV file upload
   - Parses and imports the data with the following field mapping:

   | TSV Column | Maps To | Notes |
   |------------|---------|-------|
   | ROOT | Root's identifier | Group entries with the same ROOT under one Root |
   | LEMMA | Lexeme's lemma field | Group entries with the same LEMMA under one Lexeme |
   | FORM | Inflection's form field | |
   | ANALYSIS | Inflection's analysis, plus extract POS and features | POS is everything before the first `:`, features is everything after |
   | GLOSS | Lexeme's gloss field | |

3. Add a simple upload UI to trigger the import

---

## Submission Instructions

1. **Do NOT commit to the `main` branch**
2. Make all your changes in your feature branch
3. When complete, push your branch and create a **Pull Request** targeting `main`
4. In your PR description, include:
   - A brief summary of what you implemented
   - Any design decisions you made
   - Known limitations or things you would improve with more time
   - Approximately how long you spent on the assignment

---

## Evaluation Criteria

Your submission will be evaluated on:

1. **Functionality**: Can we pull your branch, run the services, and:
   - See Lexicon Projects in the UI
   - Create a new Lexicon Project
   - Import Maknuune data via TSV upload
   - View and navigate the Root → Lexeme → Inflection hierarchy
   - Add, modify, and delete Roots, Lexemes, and Inflections

2. **Code Quality**: Does your code follow the existing patterns in the codebase?

3. **PR Quality**: Is your PR well-documented with a clear description?

---

## Tips for Success

- **Start by understanding the codebase**: Have your AI assistant explore the existing project types, especially `PhraseProject` (simpler) and `FunctionProject` (more complex hierarchy)
- **Follow existing patterns strictly**: The codebase has consistent patterns for models, schemas, repositories, services, and routers. Your implementation should match these patterns.
- **Test incrementally**: Don't try to build everything at once. Get the backend working first, then the frontend.
- **Ask your AI to explain**: Before making changes, have your AI explain what the existing code does and how your changes fit in.
- **Don't over-engineer**: Implement what's asked. You don't need versioning, complex flags, or features not mentioned in the requirements.

Good luck!
