# Interview Question Generator

This is a simple browser-based app that generates three role-specific interview questions from a job title using the Google Gemini API.

## What it does

- Enter a job title such as `Customer Success Manager`.
- Paste a valid Gemini API key in the app.
- Generate three concise, role-specific interview questions.

## How to run

1. Open `index.html` in a browser.
2. Enter your Gemini API key.
3. Type a job title.
4. Click **Generate Questions**.

## Project Structure

- `index.html` - Main app markup
- `css/main.css` - Styling
- `js/main.js` - Question generation logic and API call

## Notes

- The API key is only used in your browser session and is not stored in the project.
- The app makes a direct request to Gemini from the frontend, so no backend server is required.