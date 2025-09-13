import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export default function App() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });

        const [{ result }] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const name = document.querySelector("h1")?.innerText || null;
            const designation =
              document.querySelector(".text-body-medium")?.innerText || null;
            const organisation =
              document.querySelector(".inline-show-more-text--is-collapsed")
                ?.innerText || null;
            const profileEmail =
              document
                .querySelector('a[href^="mailto:"]')
                ?.getAttribute("href")
                ?.replace("mailto:", "") || null;

            return { name, designation, organisation, profileEmail };
          },
        });

        if (!result) {
          setError("No data found");
          setLoading(false);
          return;
        }

        const API_KEY = process.env.REACT_APP_HUNTER_API_KEY;

        let hunterData = null;
        const domain = result?.organisation
          ? result.organisation.toLowerCase().replace(/\s+/g, "") + ".com"
          : "linkedin.com";

        const parts = result?.name ? result.name.split(" ") : [];
        const firstName = encodeURIComponent(parts[0] || "");
        const lastName = encodeURIComponent(parts[1] || "");

        try {
          const res = await fetch(
            `https://api.hunter.io/v2/email-finder?domain=${domain}&first_name=${firstName}&last_name=${lastName}&api_key=${API_KEY}`
          );
          const data = await res.json();
          hunterData = data?.data || null;
          console.log("Hunter API Response:", hunterData);
        } catch (err) {
          console.error("Error fetching email", err);
        }

        // Merge data with fallback to LinkedIn scraping
        const finalProfile = {
          name:
            (hunterData?.first_name && hunterData?.last_name
              ? `${hunterData.first_name} ${hunterData.last_name}`
              : result.name) || null,

          email: hunterData?.email || result.profileEmail || null,

          organisation: hunterData?.company || result.organisation || null,

          designation: extractDesignation(result.designation) || null,
        };

        setProfile(finalProfile);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("Error fetching profile");
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  function extractDesignation(headline) {
    if (!headline) return null;

    const parts = headline
      .split(/\||–|—|•|,|@/)
      .map((p) => p.trim())
      .filter(Boolean);

    const titleLike = parts.find((p) => {
      const lower = p.toLowerCase();

      const jobKeywords = [
        "engineer",
        "developer",
        "manager",
        "designer",
        "consultant",
        "analyst",
        "specialist",
        "strategist",
        "recruiter",
        "associate",
        "officer",
        "lead",
        "architect",
        "founder",
        "ceo",
        "cto",
        "cfo",
        "coo",
        "intern",
        "officer",
        "director",
      ];

      return jobKeywords.some((keyword) => lower.includes(keyword));
    });

    return titleLike || parts[0]; // fallback: first part
  }

  return (
    <div className="p-3 w-80 rounded-lg">
      <div className="bg-white shadow-xl rounded-2xl p-4 space-y-4 border border-gray-100">
        <h2 className="text-xl font-bold text-center text-gray-800 tracking-tight">
          🔎 LinkedIn Hunter
        </h2>

        {loading && (
          <div className="flex justify-center items-center py-4">
            <Loader2 className="animate-spin h-6 w-6 text-blue-500" />
          </div>
        )}

        {!loading && error && (
          <div className="bg-red-50 text-red-600 border border-red-200 rounded-lg text-center px-3 py-2 text-sm font-medium">
            {error}
          </div>
        )}

        {!loading && profile && (
          <div className="space-y-3 bg-gray-50 p-3 rounded-xl shadow-inner">
            <div className="flex flex-col">
              <span className="text-gray-600 font-bold">Name:</span>
              <span className="text-gray-900">{profile.name || "N/A"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-600 font-bold">Designation:</span>
              <span className="text-gray-900 break-words leading-snug">
                {profile.designation || "N/A"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-600 font-bold">Organisation:</span>
              <span className="text-gray-900">
                {profile.organisation || "N/A"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-600 font-bold">Email:</span>
              <span className="text-gray-900 break-all">
                {profile.email || "No data found"}
              </span>
            </div>
          </div>
        )}
        <div className="flex justify-center">
          <button
            className="w-1/2 bg-blue-600 text-white rounded-xl py-2 font-medium shadow hover:bg-blue-700 active:scale-95 transition-all duration-150"
            onClick={() => window.location.reload()}
          >
            Refresh
          </button>
        </div>
        <p className="text-[11px] text-gray-400 text-center">
          Powered by{" "}
          <span className="font-semibold">
            <a href="https://hunter.io/">Hunter.io</a>
          </span>
        </p>
      </div>
    </div>
  );
}
