# Recruit.me

Recruit.me is a demo recruiting portal that now relies entirely on **AWS Cognito** for identity. The backend is a thin FastAPI proxy that forwards sign-up, confirmation, login, refresh, and password-reset flows to Cognito, while the Next.js frontend stores the returned tokens client-side and calls the backend for protected resources.

## Tech Stack
- **Frontend**: Next.js 14 (App Router), React 18, Tailwind CSS
- **Backend**: FastAPI, Pydantic v2, Uvicorn
- **Authentication**: AWS Cognito User Pools (no database)

## Project Structure
```
Recruit.me/
├── backend/
│   ├── app/
│   │   ├── core/config.py          # Pydantic settings (Cognito + CORS)
│   │   ├── dependencies/auth.py    # FastAPI dependency that validates Cognito access tokens
│   │   ├── routes/auth.py          # Signup / confirm / login / refresh / forgot-password proxy routes
│   │   ├── services/cognito.py     # Thin boto3 + JWKS wrapper
│   │   └── schemas.py              # Request/response models
│   ├── main.py                     # Entrypoint for Uvicorn
│   ├── requirements.txt            # Backend dependencies
│   └── test_setup.py               # Optional installer/verification script
├── frontend/                       # Next.js application (see lib/api.js and auth-related pages)
└── README.md
```

## Backend Configuration
Create `backend/.env` (or export the same variables) and supply your Cognito pool details:

```
COGNITO_REGION=us-east-1
COGNITO_USER_POOL_ID=REPLACE_ME
COGNITO_APP_CLIENT_ID=REPLACE_ME
COGNITO_APP_CLIENT_SECRET=          # leave empty for public clients
COGNITO_AUTO_CONFIRM=false
COGNITO_JWKS_CACHE_TTL=3600
API_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

> Create a Cognito User Pool, an App Client (with or without a secret), enable the `USER_PASSWORD_AUTH` and `ALLOW_REFRESH_TOKEN_AUTH` flows, and ensure the backend IAM principal can call `cognito-idp:SignUp`, `InitiateAuth`, `ForgotPassword`, `ConfirmForgotPassword`, etc.

## Backend Quick Start
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is served at `http://localhost:8000/api`. All authentication endpoints live under `/api/auth/*`.

### Core Endpoints
| Route | Method | Description |
|-------|--------|-------------|
| `/api/health` | GET | Health probe for the FastAPI service. |
| `/api/auth/signup` | POST | Forward signup to Cognito (`email`, `password`). |
| `/api/auth/confirm-signup` | POST | Confirm user with verification `code`. |
| `/api/auth/resend-confirmation` | POST | Resend verification code. |
| `/api/auth/login` | POST | Exchange credentials for Cognito token bundle. |
| `/api/auth/refresh` | POST | Refresh tokens with the Cognito refresh token. |
| `/api/auth/forgot-password` | POST | Trigger password reset code. |
| `/api/auth/forgot-password/confirm` | POST | Submit reset `code` + `new_password`. |
| `/api/auth/me` | GET | Return decoded claims for the provided access token. |

All protected routes expect `Authorization: Bearer <accessToken>` and are verified against Cognito JWKS.

### Validation Checklist (curl)
```bash
# Health
curl -s http://localhost:8000/api/health

# Signup
curl -s -X POST http://localhost:8000/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOU@example.com","password":"YourStrongP@ss1"}'

# Confirm signup (if auto-confirm is disabled)
curl -s -X POST http://localhost:8000/api/auth/confirm-signup \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOU@example.com","code":"123456"}'

# Login
curl -s -X POST http://localhost:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOU@example.com","password":"YourStrongP@ss1"}'

# Protected route (replace ACCESS_TOKEN with the value from login)
curl -s http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer ACCESS_TOKEN"

# Refresh (replace REFRESH_TOKEN accordingly)
curl -s -X POST http://localhost:8000/api/auth/refresh \
  -H 'Content-Type: application/json' \
  -d '{"refresh_token":"REFRESH_TOKEN"}'

# Forgot password
curl -s -X POST http://localhost:8000/api/auth/forgot-password \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOU@example.com"}'

# Confirm forgot password
curl -s -X POST http://localhost:8000/api/auth/forgot-password/confirm \
  -H 'Content-Type: application/json' \
  -d '{"email":"YOU@example.com","code":"123456","new_password":"NewStrongP@ss1"}'
```

## Frontend Notes
- `frontend/lib/api.js` centralises API calls and token storage (`accessToken`, `idToken`, `refreshToken`, `tokenType`, `expiresIn`).
- `app/components/AuthForm.js` handles login/sign-up and persists the token bundle.
- `app/dashboard/page.js` and `app/profile/page.js` fetch `/api/auth/me` using the access token to display Cognito claims, while showing the raw tokens for convenience.
- `app/forgot-password/page.js` drives the Cognito forgot-password + confirm flow.

Launch the frontend with:
```bash
cd frontend
npm install
npm run dev
```

Point the app at the backend by setting `NEXT_PUBLIC_API_BASE_URL` (defaults to `http://localhost:8000/api`).

---

With this refactor there is **no application database**. Cognito is the sole source of truth for identities, and FastAPI simply validates JWTs via Cognito’s JWKS endpoint before allowing access to protected resources. Frontend state consists of the Cognito token bundle stored in `localStorage`. Add additional domain routes by protecting them with the `get_current_claims` dependency.*** End Patch
