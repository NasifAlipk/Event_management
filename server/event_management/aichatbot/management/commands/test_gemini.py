from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Run one safe Gemini generation check using the configured backend model."

    def handle(self, *args, **options):
        self.stdout.write(f"model={settings.GEMINI_MODEL}")
        self.stdout.write(f"key_loaded={bool(settings.GEMINI_API_KEY)}")
        if not settings.GEMINI_API_KEY:
            raise CommandError("result=missing_api_key")

        from google import genai
        from google.genai import types

        try:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents="Reply with OK.",
                config=types.GenerateContentConfig(max_output_tokens=8),
            )
            if not (response.text or "").strip():
                raise CommandError("result=empty_response")
            self.stdout.write(self.style.SUCCESS("result=ok"))
        except Exception as exc:
            name = type(exc).__name__.casefold()
            message = str(exc).casefold()
            if "connect" in name or "timeout" in name or "network" in message:
                category = "network_failure"
            elif "quota" in message or "resourceexhausted" in name or "ratelimit" in name:
                category = "quota_or_rate_limit"
            elif "permission" in message or "unauthenticated" in name or "api key" in message:
                category = "invalid_api_key_or_access"
            elif "notfound" in name or "not found" in message or "model" in message and "available" in message:
                category = "model_unavailable"
            else:
                category = "provider_error"
            raise CommandError(f"result={category}") from exc
