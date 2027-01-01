# Customer identity and access

Apply the migrations and regenerate the Prisma client before starting a fresh checkout. On Windows, stop the backend before generating the client so the Prisma engine is unlocked. From the backend folder, these commands use the environment file directly.

```powershell
node --env-file=../.env ../node_modules/prisma/build/index.js migrate deploy
node --env-file=../.env ../node_modules/prisma/build/index.js generate
```

Use the development seed only on an empty demo database. It wipes existing records. Start both services with `npm run dev` from the repository root.

## Try the flows

- Choose **Mobile OTP** and enter the seeded primary number 9000000001. Use **Password** for existing email accounts and staff.
- Choose **Register** for a new Indian mobile number. Verification creates a customer, a prepaid or postpaid account and a primary line. New customers sign in by OTP.
- Open **My Connections** to edit the profile. To add a line, select the owning account and verify a new number. Existing numbers cannot be transferred from other accounts.
- Choose **Verify alternate contact** and confirm the two separate codes. The primary and alternate numbers must differ.
- Choose **Replace SIM** to verify a request using the saved alternate. If the primary is lost, use **Lost your SIM?** on the login screen. Recovery requires the matching primary and saved alternate, then a code sent to that alternate. Recovery only creates a service request. It grants no session and does not provision a physical SIM.

## Verification contract

Under `/api/v1/auth`, use `otp/request` for login, register or lost and `account/request` for authenticated link, alternate or sim actions. The response includes challengeId, expiresAt and maskedPhone. Send challengeId and the six-digit code as strings to the matching verify endpoint. Alternate enrollment also requires primaryCode. See [the input schemas](../backend/src/modules/auth/otp.ts).

Only the latest challenge for an identity is usable. Default expiry is 300 seconds and the default lockout is 15 minutes after three failed attempts. Failed password and OTP attempts share a database counter. Resending to the same destination requires a 30-second wait. Administrators can lower expiry and the attempt limit in live system settings. Sample settings are isolated.

## SMS and deployment

For local fictional accounts, set `SHOW_DEMO_OTP=true` with no SMS webhook. Run `npm run dev` in the project root and look for `[api] [OTP]` in that terminal. If running separately, look for `[OTP]` in the backend terminal. The API never returns the code. Keep this mode on localhost and never expose it through a tunnel or reverse proxy.

For delivery, configure `SMS_WEBHOOK_URL` as an HTTPS endpoint and `SMS_WEBHOOK_TOKEN` as its bearer token. The endpoint must accept a JSON POST with to, body and category, and return a successful HTTP status when accepted. Production requires this configuration and never includes codes in API responses. Verify delivery with your own provider before deployment. The project simulates network activation and SIM identifiers. Use a carrier integration for real provisioning.
