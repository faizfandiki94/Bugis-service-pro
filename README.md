# Bugis Service Pro

Premium restaurant service staff training and hourly task management for managers.

## What Is Included

- Next.js, TypeScript, Tailwind CSS app
- Firebase client SDK setup
- Firestore realtime listeners with `onSnapshot`
- Manager demo login with password `1234`
- Anonymous Firebase Auth session for demo security rules
- Login history tracking in Firestore
- Staff profiles, skill matrix, performance graphs, potential review, side jobs, hourly planner, coaching notes, reports, and settings
- Seed data for Bugis Junction, one manager, five staff, Staff A hourly tasks, coaching note, potential review, and training progress

## Firebase Setup

1. Create a Firebase project.
2. Enable Firestore Database.
3. Enable Authentication, then turn on Anonymous sign-in.
4. Copy `.env.example` to `.env.local`.
5. Fill in the Firebase web app values:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_OUTLET_ID=bugis-junction
```

6. Publish the demo rules from `firestore.rules`.

These rules require `request.auth != null`, so users must pass through the manager login flow. For production, replace anonymous auth with Firebase Auth manager accounts and add custom claims or role checks.

## Local Development

```bash
npm install
npm run seed
npm run dev
```

Open `http://localhost:3000`.

Login with any manager name and password:

```text
1234
```

## Firestore Structure

The app writes to:

```text
outlets/{outletId}
outlets/{outletId}/managers/{managerId}
outlets/{outletId}/login_history/{loginId}
outlets/{outletId}/staff_profiles/{staffId}
outlets/{outletId}/staff_profiles/{staffId}/skills/{skillId}
outlets/{outletId}/staff_profiles/{staffId}/hourly_tasks/{taskId}
outlets/{outletId}/staff_profiles/{staffId}/coaching_notes/{noteId}
outlets/{outletId}/staff_profiles/{staffId}/potential_reviews/{reviewId}
outlets/{outletId}/staff_profiles/{staffId}/training_progress/{progressId}
outlets/{outletId}/skill_categories/{skillCategoryId}
outlets/{outletId}/side_job_categories/{sideJobId}
outlets/{outletId}/reports/{reportId}
```

Important app data is stored in Firestore and synced with realtime listeners. Browser session storage is used only to remember the current manager session during the tab session, not as the database.

## Deployment On Vercel

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Add all `NEXT_PUBLIC_FIREBASE_*` environment variables.
4. Deploy.

Seed Firestore locally once with `npm run seed`, or run the same script from a trusted machine with the production Firebase web config.

## Deployment On Firebase Hosting

Install Firebase CLI, then:

```bash
npm run build
firebase deploy --only hosting,firestore:rules
```

For Firebase Hosting with Next.js SSR, use Firebase App Hosting or deploy the built Next.js app through a supported adapter. Vercel is the simplest free hosting path for this project.
