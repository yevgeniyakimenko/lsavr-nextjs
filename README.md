# LSavr

Save links and share them between your devices, with no account or app to install. It's live at [lsavr.online](https://lsavr.online).

## Features

- **Device linking:** a new device shows a code, and you approve it on a device that already has your links
- **QR codes:** show any saved link as a QR code for a nearby phone to open
- **Scanning:** add a link by pointing the camera at a QR code, a barcode or a printed URL. Recognition runs in the browser, so images aren't uploaded
- **System sharing:** install it as a web app to share links to it from other apps, or use Apple Shortcuts on iPhone, iPad and Mac
- **Export:** download your links as a tab-separated table

## How access works

Each browser keeps a random device ID, and linked devices share the same one. That ID is the only thing that gives access to a list, so treat it like a password.

IP addresses are stored only as hashes. They're used for two things:

- Suggesting that you link a new browser when LSavr has recently been used on the same network. The suggestion never gives access to anyone's links.
- Limiting how many requests one network can make, to prevent abuse. These request counts are deleted within minutes.

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI, MongoDB with TypeORM, and Joi. Scanning uses the Barcode Detection API or html5-qrcode, plus PaddleOCR on ONNX Runtime Web for printed URLs.

## Getting started

You need Node.js with Corepack enabled, and a MongoDB database.

1. Create `.env.local`:

   | Variable       | Purpose                                                                      |
   | -------------- | ---------------------------------------------------------------------------- |
   | `DATABASE_URL` | MongoDB connection string                                                    |
   | `PEPPER`       | Secret mixed into stored hashes. Generate one with `openssl rand -base64 32` |

   Keep `PEPPER` the same between deployments. Changing it cancels pending device links, resets rate limits and stops the same-network suggestion from recognizing earlier visits.

2. Install and run:

   ```bash
   yarn install
   yarn dev
   ```

3. Open <http://localhost:3000>.

Browsers allow camera access only on `localhost` or over HTTPS. To test scanning from another device, use `yarn dev:https`.

## Checks

```bash
yarn test
yarn check
yarn lint
```

The rate limit storage tests need a MongoDB server and are skipped without one. To include them:

```bash
TEST_DATABASE_URL=mongodb://localhost:27017 yarn test
```
