require("dotenv").config();
const { translateText } = require("../services/translate.service.gemini");
const { pickGlossary } = require("../services/industryTerms");

(async () => {
  const text = "集合場所は東京駅です。";

  console.log("=== Glossary lookup ===");
  console.log("ja->en:", pickGlossary(text, "ja", "en"));
  console.log("ja->en-US:", pickGlossary(text, "ja", "en-US"));
  console.log("jp->en:", pickGlossary(text, "jp", "en"));
  console.log("Japanese->English:", pickGlossary(text, "Japanese", "English"));

  console.log("\n=== Translation ja->en ===");
  console.log(await translateText(text, "en", "ja"));

  console.log("\n=== Translation ja->en-US ===");
  console.log(await translateText(text, "en-US", "ja"));
})();
