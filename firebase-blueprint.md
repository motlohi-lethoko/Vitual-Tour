# Metaverse Tour Of Lesotho Blueprint

## Entities

### UserProfile
- `uid`: string (Auth UID)
- `email`: string
- `displayName`: string
- `photoURL`: string
- `role`: enum ['user', 'admin']
- `subscriptionLevel`: enum ['free', 'premium']
- `joinedAt`: timestamp
- `preferredLocations`: string[] (tracked via AI)

### Experience
- `id`: string
- `title`: string
- `description`: string
- `unityUrl`: string (Path to WebGL build)
- `thumbnailUrl`: string
- `levelRequired`: enum ['free', 'premium']
- `uploadedBy`: string (Admin UID)
- `createdAt`: timestamp

### Review
- `id`: string
- `userId`: string
- `experienceId`: string
- `rating`: number (1-5)
- `comment`: string
- `createdAt`: timestamp

### InteractionLog
- `userId`: string
- `action`: string (e.g., 'ask_guide', 'visit_experience')
- `metadata`: object (e.g., { location: 'Thaba Bosiu' })
- `timestamp`: timestamp

### Payment
- `id`: string (PayPal Order ID)
- `userId`: string
- `amount`: number
- `status`: string
- `createdAt`: timestamp
