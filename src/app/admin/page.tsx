import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdminAuthed } from "@/lib/admin/auth";
import { pool } from "@/lib/db";
import { getRegistrationFeesAdmin } from "@/lib/queries/registrationFeesAdmin";
import { getSubmissionGuidelinesAdmin } from "@/lib/queries/submissionGuidelinesAdmin";
import { AdminShell } from "./AdminShell";
import { DataTable } from "./DataTable";
import { Overview } from "./Overview";
import { ConferencesView } from "./views/ConferencesView";
import { AboutSectionView } from "./views/AboutSectionView";
import { AboutFeaturesView } from "./views/AboutFeaturesView";
import { DeadlinesView } from "./views/DeadlinesView";
import { TermsOfServiceView } from "./views/TermsOfServiceView";
import { PrivacyPoliciesView } from "./views/PrivacyPoliciesView";
import { SponsorsView } from "./views/SponsorsView";
import { AccommodationsView } from "./views/AccommodationsView";
import { VenuesView } from "./views/VenuesView";
import { CommitteeGroupsView } from "./views/CommitteeGroupsView";
import { SubmissionGuidelinesView } from "./views/SubmissionGuidelinesView";
import { RegistrationFeesView } from "./views/RegistrationFeesView";
import { TracksView } from "./views/TracksView";
import { CommitteeMembersView } from "./views/CommitteeMembersView";
import { getAboutSection, getAboutFeatures } from "@/lib/queries/about";
import { getTracksAdmin } from "@/lib/queries/tracksAdmin";
import { getDeadlines } from "@/lib/queries/deadlines";
import { getTermsOfServiceAdmin } from "@/lib/queries/termsOfServiceAdmin";
import { getPrivacyPoliciesAdmin } from "@/lib/queries/privacyPoliciesAdmin";
import { getSupportingInstitutionsAdmin } from "@/lib/queries/supportingInstitutionsAdmin";
import { getAccommodationsAdmin } from "@/lib/queries/accommodationsAdmin";
import { getVenuesAdmin } from "@/lib/queries/venuesAdmin";
import { getSpeakersAdmin } from "@/lib/queries/speakersAdmin";
import { SpeakersView } from "./views/SpeakersView";
import {
  getCommitteeMembersByYear,
  getCommitteeGroupOptions,
} from "@/lib/queries/committeeMembersAdmin";
import { getCommitteeGroupsAdmin } from "@/lib/queries/committeeGroupsAdmin";

export const instant = false;

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; year?: string; q?: string }>;
}) {
  await connection();

  if (!(await isAdminAuthed())) redirect("/admin/login?required=1");

  const sp = await searchParams;
  const currentTab = sp.tab ?? "overview";
  const searchQuery = sp.q ?? "";

  const { rows: years } = await pool.query<{ year: number; is_active: boolean }>(
    "SELECT year, is_active FROM conferences ORDER BY year ASC"
  );

  const activeRow = years.find((y) => y.is_active);
  const activeYear = activeRow?.year ?? years[0]?.year ?? 2027;
  const currentYear = sp.year ? parseInt(sp.year, 10) : activeYear;

  async function count(table: string, yearScoped = true): Promise<number> {
    try {
      if (yearScoped) {
        const r = await pool.query(
          `SELECT count(*)::int AS c FROM ${table} WHERE year = $1`,
          [currentYear]
        );
        return r.rows[0].c;
      }
      const r = await pool.query(`SELECT count(*)::int AS c FROM ${table}`);
      return r.rows[0].c;
    } catch {
      return 0;
    }
  }

  const stats = {
    conferences: years.length,
    about: await count("about_sections"),
    features: await count("about_features"),
    deadlines: await count("deadlines"),
    speakers: await count("speakers"),
    tracks: await count("tracks"),
    committeeGroups: await count("committee_groups"),
    committeeMembers: await count("committee_members", false),
    submissionGuidelines: await count("submission_guidelines"),
    registrationFees: await count("registration_fees"),
    venues: await count("venues"),
    accommodations: await count("accommodations"),
    sponsors: await count("supporting_institutions"),
  };

  let rows: Record<string, unknown>[] = [];

  // Conferences — all years, no filter
  if (currentTab === "conferences") {
    const r = await pool.query(
      `SELECT id, year, title, theme, location, is_active, footer_description,
              to_char(start_date, 'YYYY-MM-DD') AS start_date,
              to_char(end_date,   'YYYY-MM-DD') AS end_date
       FROM conferences
       ORDER BY year ASC`
    );
    rows = r.rows;
  } else if (currentTab !== "overview") {
    try {
      const r = await pool.query(
        `SELECT * FROM ${currentTab} WHERE year = $1 ORDER BY id ASC LIMIT 300`,
        [currentYear]
      );
      rows = r.rows;
    } catch {
      rows = [];
    }
  }

  // About Section + About Features
  let aboutSectionData: Awaited<ReturnType<typeof getAboutSection>> = null;
  let aboutFeaturesData: Awaited<ReturnType<typeof getAboutFeatures>> = [];
  if (currentTab === "about_sections" || currentTab === "about_features") {
    try {
      [aboutSectionData, aboutFeaturesData] = await Promise.all([
        getAboutSection(currentYear),
        getAboutFeatures(currentYear),
      ]);
    } catch {
      // ignore
    }
  }

  // Deadlines
  let speakersData: Awaited<ReturnType<typeof getSpeakersAdmin>> = [];
  if (currentTab === "speakers") {
    try { speakersData = await getSpeakersAdmin(currentYear); } catch {}
  }

  let tracksData: Awaited<ReturnType<typeof getTracksAdmin>> = [];
  if (currentTab === "tracks") {
    try {
      tracksData = await getTracksAdmin(currentYear);
    } catch {
      tracksData = [];
    }
  }

  let deadlinesData: Awaited<ReturnType<typeof getDeadlines>> = [];
  if (currentTab === "deadlines") {
    try {
      deadlinesData = await getDeadlines(currentYear);
    } catch {
      // ignore
    }
  }

  // Committee Members
  let committeeMembersData: Awaited<ReturnType<typeof getCommitteeMembersByYear>> = [];
  let committeeGroupOptions: Awaited<ReturnType<typeof getCommitteeGroupOptions>> = [];
  if (currentTab === "committee_members") {
    try {
      [committeeMembersData, committeeGroupOptions] = await Promise.all([
        getCommitteeMembersByYear(currentYear),
        getCommitteeGroupOptions(currentYear),
      ]);
    } catch {
      // ignore
    }
  }

  // Client-side search
  let committeeGroupsData: Awaited<ReturnType<typeof getCommitteeGroupsAdmin>> = [];
  if (currentTab === "committee_groups") {
    try {
      committeeGroupsData = await getCommitteeGroupsAdmin(currentYear);
    } catch (err) {
      console.error("committee_groups load error:", (err as Error).message);
    }
  }

  let submissionGuidelinesData: Awaited<ReturnType<typeof getSubmissionGuidelinesAdmin>> = [];
  if (currentTab === "submission_guidelines") {
    try {
      submissionGuidelinesData = await getSubmissionGuidelinesAdmin(currentYear);
    } catch (err) {
      console.error("submission_guidelines load error:", (err as Error).message);
    }
  }

  let registrationFeesData: Awaited<ReturnType<typeof getRegistrationFeesAdmin>> = [];
  if (currentTab === "registration_fees") {
    try {
      registrationFeesData = await getRegistrationFeesAdmin(currentYear);
    } catch (err) {
      console.error("registration_fees load error:", (err as Error).message);
    }
  }

  let venuesData: Awaited<ReturnType<typeof getVenuesAdmin>> = [];
  if (currentTab === "venues") {
    try {
      venuesData = await getVenuesAdmin(currentYear);
    } catch (err) {
      console.error("venues load error:", (err as Error).message);
    }
  }

  let accommodationsData: Awaited<ReturnType<typeof getAccommodationsAdmin>> = [];
  if (currentTab === "accommodations") {
    try {
      accommodationsData = await getAccommodationsAdmin(currentYear);
    } catch (err) {
      console.error("accommodations load error:", (err as Error).message);
    }
  }

  let sponsorsData: Awaited<ReturnType<typeof getSupportingInstitutionsAdmin>> = [];
  if (currentTab === "supporting_institutions") {
    try {
      sponsorsData = await getSupportingInstitutionsAdmin(currentYear);
    } catch (err) {
      console.error("supporting_institutions load error:", (err as Error).message);
    }
  }

  let privacyData: Awaited<ReturnType<typeof getPrivacyPoliciesAdmin>> = [];
  if (currentTab === "privacy_policies") {
    try {
      privacyData = await getPrivacyPoliciesAdmin(currentYear);
    } catch (err) {
      console.error("privacy_policies load error:", (err as Error).message);
    }
  }

  let termsData: Awaited<ReturnType<typeof getTermsOfServiceAdmin>> = [];
  if (currentTab === "terms_of_service") {
    try {
      termsData = await getTermsOfServiceAdmin(currentYear);
    } catch (err) {
      console.error("terms_of_service load error:", (err as Error).message);
    }
  }

  const q = searchQuery.trim().toLowerCase();
  if (q && rows.length > 0) {
    rows = rows.filter((row) =>
      Object.values(row).some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }

  return (
    <AdminShell
      years={years}
      currentTab={currentTab}
      currentYear={currentYear}
      activeYear={activeYear}
      searchQuery={searchQuery}
    >
      {currentTab === "overview" ? (
        <Overview year={currentYear} stats={stats} />
      ) : currentTab === "conferences" ? (
        <ConferencesView rows={rows} />
      ) : currentTab === "about_sections" ? (
        <AboutSectionView
          section={aboutSectionData}
          features={aboutFeaturesData}
          year={currentYear}
        />
      ) : currentTab === "about_features" ? (
        <AboutFeaturesView features={aboutFeaturesData} year={currentYear} />
      ) : currentTab === "speakers" ? (
        <SpeakersView speakers={speakersData} year={currentYear} />
      ) : currentTab === "tracks" ? (
        <TracksView tracks={tracksData} year={currentYear} />
      ) : currentTab === "terms_of_service" ? (
        <TermsOfServiceView terms={termsData} year={currentYear} />
      ) : currentTab === "privacy_policies" ? (
        <PrivacyPoliciesView policies={privacyData} year={currentYear} />
      ) : currentTab === "supporting_institutions" ? (
        <SponsorsView sponsors={sponsorsData} year={currentYear} />
      ) : currentTab === "accommodations" ? (
        <AccommodationsView accommodations={accommodationsData} year={currentYear} />
      ) : currentTab === "venues" ? (
        <VenuesView venues={venuesData} year={currentYear} />
      ) : currentTab === "registration_fees" ? (
        <RegistrationFeesView fees={registrationFeesData} year={currentYear} />
      ) : currentTab === "submission_guidelines" ? (
        <SubmissionGuidelinesView
          guidelines={submissionGuidelinesData}
          year={currentYear}
        />
      ) : currentTab === "committee_groups" ? (
        <CommitteeGroupsView groups={committeeGroupsData} year={currentYear} />
      ) : currentTab === "deadlines" ? (
        <DeadlinesView deadlines={deadlinesData} year={currentYear} />
      ) : currentTab === "committee_members" ? (
        <CommitteeMembersView
          rows={committeeMembersData}
          groups={committeeGroupOptions}
          year={currentYear}
        />
      ) : (
        <DataTable table={currentTab} rows={rows} year={currentYear} />
      )}
    </AdminShell>
  );
}
