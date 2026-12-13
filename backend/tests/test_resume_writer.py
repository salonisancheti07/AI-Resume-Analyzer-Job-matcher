import unittest
from unittest.mock import patch

from app.services import llm_tools
from app.services.resume_writer import ResimeWriter


RESUME = """Avery Smith
SUMMARY
Backend engineer with Python and SQL experience.
EXPERIENCE
- Built a Flask API that reduced response time by 30%.
SKILLS
Python, SQL, Flask, Docker
EDUCATION
BS Computer Science
"""

JOB_DESCRIPTION = "Backend engineer: Python, FastAPI, PostgreSQL, Docker, and AWS."


class ResumeWriterTailoringTests(unittest.TestCase):
    def test_tailors_locally_without_claiming_unverified_skills(self):
        with patch.object(llm_tools, "_get_client", return_value=None):
            result = ResimeWriter().tailor_for_job(RESUME, JOB_DESCRIPTION)

        tailored = result["tailored_resume"]
        self.assertEqual(result["generation_mode"], "local")
        self.assertIn("Avery Smith", tailored)
        self.assertIn("30%", tailored)
        self.assertIn("RELEVANT SKILLS", tailored)
        self.assertIn("Python", tailored)
        self.assertNotIn("AWS", tailored)
        self.assertNotIn("Top 20 keywords", tailored)

    def test_discards_quota_error_text_and_uses_local_tailoring(self):
        with (
            patch.object(llm_tools, "_get_client", return_value=object()),
            patch.object(
                llm_tools,
                "generate_tailored_resume_with_status",
                return_value=("", False, "OpenAI quota is exhausted."),
            ),
        ):
            result = ResimeWriter().tailor_for_job(RESUME, JOB_DESCRIPTION)

        self.assertEqual(result["generation_mode"], "local")
        self.assertIn("Avery Smith", result["tailored_resume"])
        self.assertNotIn("quota", result["tailored_resume"].lower())

    def test_uses_provider_generated_resume_when_available(self):
        generated_resume = "Avery Smith\nExperience\nBuilt verified Python services."
        with (
            patch.object(llm_tools, "_get_client", return_value=object()),
            patch.object(
                llm_tools,
                "generate_tailored_resume_with_status",
                return_value=(generated_resume, True, None),
            ),
        ):
            result = ResimeWriter().tailor_for_job(RESUME, JOB_DESCRIPTION)

        self.assertEqual(result["generation_mode"], "openai")
        self.assertEqual(result["tailored_resume"], generated_resume)


if __name__ == "__main__":
    unittest.main()
