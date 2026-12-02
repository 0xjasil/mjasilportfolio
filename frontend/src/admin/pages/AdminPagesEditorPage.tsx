import { useState } from "react";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { CloudinaryUploadField } from "@frontend/admin/components/CloudinaryUploadField";
import {
  cmsQueryKeys,
  getAdminCmsFn,
  saveSiteContentFn,
} from "@frontend/lib/cms-api";
import type { CmsSiteContent } from "@frontend/types/cms-types";

export function AdminPagesEditorPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });

  const [site, setSite] = useState<CmsSiteContent>(() => data.siteContent);
  const [skillsText, setSkillsText] = useState(() =>
    (data.siteContent.skills ?? [])
      .map((s) => `${s.category} | ${s.technologies}`)
      .join("\n")
  );
  const [servicesText, setServicesText] = useState(() =>
    data.siteContent.contact.services.join("\n")
  );
  const [teamText, setTeamText] = useState(() =>
    data.siteContent.contact.team
      .map((m) => `${m.role} | ${m.name}`)
      .join("\n")
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (payload: CmsSiteContent) =>
      saveSiteContentFn({ data: payload }),
    onSuccess: async () => {
      setErrorNotice(null);
      setSavedNotice("Editorial & site settings updated.");
      await queryClient.invalidateQueries({ queryKey: ["cms"] });
    },
    onError: (err) => {
      setSavedNotice(null);
      setErrorNotice(err instanceof Error ? err.message : "Could not save.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const services = servicesText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const team = teamText
      .split("\n")
      .map((line) => {
        const [role, ...rest] = line.split("|");
        return {
          role: (role ?? "").trim(),
          name: rest.join("|").trim(),
        };
      })
      .filter((t) => t.role && t.name);

    const skills = skillsText
      .split("\n")
      .map((line) => {
        const [category, ...rest] = line.split("|");
        return {
          category: (category ?? "").trim(),
          technologies: rest.join("|").trim(),
        };
      })
      .filter((s) => s.category && s.technologies);

    saveMutation.mutate({
      ...site,
      skills,
      contact: {
        ...site.contact,
        services,
        team,
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <span className="tag in">
            <span>Editorial Copy</span>
          </span>
          <h1 className="mt-3 text-base font-bold uppercase">
            Pages, Tagline, About &amp; Contact
          </h1>
        </div>

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="btn-bracket is-active"
        >
          <span>{saveMutation.isPending ? "Saving..." : "Publish changes"}</span>
        </button>
      </div>

      {savedNotice && (
        <p className="border border-[var(--asa-white)] bg-[var(--asa-faint)] p-3 text-xs">
          {savedNotice}
        </p>
      )}
      {errorNotice && (
        <p className="border border-destructive p-3 text-xs text-destructive">
          {errorNotice}
        </p>
      )}

      {/* Home & Global SEO */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          Home Tagline, Logo &amp; SEO
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CloudinaryUploadField
            label="Brand Logo URL"
            required
            folder="portfolio/brand"
            ratio="1:1"
            value={site.home.logo}
            showPreview={false}
            placeholder="/jasil-portrait.png"
            onChange={(logo) =>
              setSite({
                ...site,
                home: { ...site.home, logo },
              })
            }
          />

          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Global SEO Title
            </span>
            <input
              required
              value={site.seo.title}
              onChange={(e) =>
                setSite({
                  ...site,
                  seo: { ...site.seo, title: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Developer / Brand Name
          </span>
          <input
            required
            value={site.home.name}
            onChange={(e) =>
              setSite({
                ...site,
                home: { ...site.home, name: e.target.value },
              })
            }
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Tagline Line 1
          </span>
          <input
            required
            value={site.home.taglineLine1}
            onChange={(e) =>
              setSite({
                ...site,
                home: { ...site.home, taglineLine1: e.target.value },
              })
            }
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            Tagline Line 2
          </span>
          <input
            required
            value={site.home.taglineLine2}
            onChange={(e) =>
              setSite({
                ...site,
                home: { ...site.home, taglineLine2: e.target.value },
              })
            }
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>
      </section>

      {/* About Sections & Pillars */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          About Page Sections &amp; Pillars
        </h2>

        {site.aboutSections.map((sec, sIdx) => (
          <div
            key={sIdx}
            className="space-y-3 border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-4"
          >
            <label className="block">
              <span className="mb-1 block text-[10px] uppercase text-[var(--asa-gray)]">
                Section Label
              </span>
              <input
                value={sec.label}
                onChange={(e) => {
                  const next = [...site.aboutSections];
                  next[sIdx] = { ...sec, label: e.target.value };
                  setSite({ ...site, aboutSections: next });
                }}
                className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-1.5 text-xs focus:border-[var(--asa-white)] focus:outline-none"
              />
            </label>

            {sec.parts.map((part, pIdx) =>
              part.type === "text" ? (
                <label key={pIdx} className="block">
                  <span className="mb-1 block text-[10px] uppercase text-[var(--asa-gray)]">
                    Statement Copy
                  </span>
                  <textarea
                    rows={3}
                    value={part.value}
                    onChange={(e) => {
                      const next = [...site.aboutSections];
                      const nextParts = [...sec.parts];
                      nextParts[pIdx] = { type: "text", value: e.target.value };
                      next[sIdx] = { ...sec, parts: nextParts };
                      setSite({ ...site, aboutSections: next });
                    }}
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-1.5 text-xs focus:border-[var(--asa-white)] focus:outline-none"
                  />
                </label>
              ) : (
                <div key={pIdx} className="grid grid-cols-2 gap-3">
                  <input
                    value={part.line1}
                    onChange={(e) => {
                      const next = [...site.aboutSections];
                      const nextParts = [...sec.parts];
                      nextParts[pIdx] = { ...part, line1: e.target.value };
                      next[sIdx] = { ...sec, parts: nextParts };
                      setSite({ ...site, aboutSections: next });
                    }}
                    className="border border-[var(--asa-dim)] bg-[var(--asa-black)] px-2 py-1 text-xs"
                  />
                  <input
                    value={part.line2}
                    onChange={(e) => {
                      const next = [...site.aboutSections];
                      const nextParts = [...sec.parts];
                      nextParts[pIdx] = { ...part, line2: e.target.value };
                      next[sIdx] = { ...sec, parts: nextParts };
                      setSite({ ...site, aboutSections: next });
                    }}
                    className="border border-[var(--asa-dim)] bg-[var(--asa-black)] px-2 py-1 text-xs"
                  />
                </div>
              )
            )}

            {sec.items && (
              <div className="space-y-3 pt-2">
                <p className="text-[10px] uppercase text-[var(--asa-gray)]">
                  Pillars
                </p>
                {sec.items.map((item, iIdx) => (
                  <div
                    key={item.num}
                    className="space-y-2 border border-[var(--asa-dim)] bg-[var(--asa-black)] p-3"
                  >
                    <input
                      value={item.title}
                      onChange={(e) => {
                        const next = [...site.aboutSections];
                        const nextItems = [...(sec.items ?? [])];
                        nextItems[iIdx] = { ...item, title: e.target.value };
                        next[sIdx] = { ...sec, items: nextItems };
                        setSite({ ...site, aboutSections: next });
                      }}
                      className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-2 py-1 text-xs font-bold"
                    />
                    <textarea
                      rows={3}
                      value={item.text}
                      onChange={(e) => {
                        const next = [...site.aboutSections];
                        const nextItems = [...(sec.items ?? [])];
                        nextItems[iIdx] = { ...item, text: e.target.value };
                        next[sIdx] = { ...sec, items: nextItems };
                        setSite({ ...site, aboutSections: next });
                      }}
                      className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      {/* Contact & Team */}
      <section className="space-y-4 border border-[var(--asa-dim)] p-5">
        <h2 className="text-xs font-bold uppercase text-[var(--asa-gray)]">
          Contact Details, Services &amp; Team
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Email
            </span>
            <input
              type="email"
              required
              value={site.contact.email}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, email: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Phone
            </span>
            <input
              required
              value={site.contact.phone}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, phone: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Instagram handle
            </span>
            <input
              required
              value={site.contact.instagram}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, instagram: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Address Line 1
            </span>
            <input
              required
              value={site.contact.addressLine1}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, addressLine1: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Address Line 2
            </span>
            <input
              value={site.contact.addressLine2}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, addressLine2: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Contact Headline
            </span>
            <input
              required
              value={site.contact.headline}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, headline: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Contact Subline
            </span>
            <input
              required
              value={site.contact.subline}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, subline: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Experience Summary
            </span>
            <input
              required
              value={site.contact.experienceSummary}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: {
                    ...site.contact,
                    experienceSummary: e.target.value,
                  },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Location
            </span>
            <input
              required
              value={site.contact.location}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, location: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              GitHub URL
            </span>
            <input
              required
              value={site.contact.githubUrl}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, githubUrl: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              LinkedIn URL
            </span>
            <input
              required
              value={site.contact.linkedinUrl}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, linkedinUrl: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Portfolio URL
            </span>
            <input
              required
              value={site.contact.portfolioUrl}
              onChange={(e) =>
                setSite({
                  ...site,
                  contact: { ...site.contact, portfolioUrl: e.target.value },
                })
              }
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
            About Skills Matrix (Category | Technologies, one per line)
          </span>
          <textarea
            rows={5}
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Production Services (one per line)
            </span>
            <textarea
              rows={5}
              value={servicesText}
              onChange={(e) => setServicesText(e.target.value)}
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Team Roster (Role | Name, one per line)
            </span>
            <textarea
              rows={5}
              value={teamText}
              onChange={(e) => setTeamText(e.target.value)}
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs"
            />
          </label>
        </div>
      </section>
    </form>
  );
}
