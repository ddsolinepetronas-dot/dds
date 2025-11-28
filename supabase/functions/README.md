# Supabase Edge Functions

This directory contains the Edge Functions for the DDS Training platform.

## Functions

### `create-admin`
Creates an admin user with email `adm@adm.com` and password `12345678`.

**Method**: `POST` or `OPTIONS`

**Response**:
- Success: `{ "success": true, "message": "Admin user created/updated successfully", "userId": "user-uuid" }`
- Error: `{ "error": "error message" }`

### `update-admin-password`
Updates the password for the admin user with email `adm@adm.com` to `12345678`.

**Method**: `POST` or `OPTIONS`

**Response**:
- Success: `{ "success": true, "message": "Admin user updated successfully", "userId": "user-uuid" }`
- Error: `{ "error": "error message" }`

### `health-check`
Simple health check to verify the function runtime is working.

**Method**: `GET` or `OPTIONS`

**Response**:
- Success: `{ "success": true, "message": "Function is healthy", "timestamp": "ISO date string" }`

### `submit-exam`
Submits exam answers and calculates the score.

**Method**: `POST` or `OPTIONS`

**Request Body**:
```json
{
  "userId": "user-uuid",
  "ddsSessionId": "session-uuid",
  "answers": [
    {
      "question_id": "question-uuid",
      "selected_answer": "A|B|C|D"
    }
  ]
}
```

**Response**:
- Success: `{ "success": true, "participationId": "participation-uuid", "score": 8, "totalQuestions": 10, "passed": true }`
- Error: `{ "error": "error message" }`

### `get-profile`
Retrieves user profile information.

**Method**: `GET` or `OPTIONS`

**Query Parameters**:
- `userId`: The ID of the user to fetch

**Response**:
- Success: `{ "success": true, "user": { ... } }`
- Error: `{ "error": "error message" }`

### `create-user`
Creates a new user with the specified role (admin or employee).

**Method**: `POST` or `OPTIONS`

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "userpassword",
  "full_name": "Full Name",
  "registration": "user registration number",
  "sector": "user sector",
  "position": "user position",
  "role": "admin|employee"
}
```

**Response**:
- Success: `{ "success": true, "message": "User created successfully as admin|employee", "userId": "user-uuid" }`
- Error: `{ "error": "error message" }`

## Environment Variables

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key

## Deployment

To deploy these functions, run:
```bash
supabase functions deploy
```

## Security Notes

- These functions use the service role key, which has full access to your database
- They should only be called from trusted sources
- Passwords are hardcoded for development purposes only