# Queue Prediction and Crowd Monitoring System

This is a local working prototype for the abstract you provided. It runs a web dashboard that can request webcam access, estimate queue activity in real time, predict near-term crowd size from the count trend, and queue threshold alerts for configured email recipients.

## Run

```powershell
node server.js
```

Open:

```text
http://localhost:4173
```

## Prototype Notes

- Camera mode uses browser `getUserMedia` and a lightweight motion-based people estimate inside the queue zone.
- Demo mode simulates people entering and leaving the queue so the threshold, prediction, browser notification, and alert log can be tested without a camera.
- The people threshold, custom alert message, and alert log can be managed from the dashboard.
- Alert log entries can be edited or deleted after they are created.
- Email alerts are recorded by the local backend in `data/alerts.json`. A production version would connect the `/api/alerts` endpoint to SMTP, SendGrid, SES, or another email provider.
