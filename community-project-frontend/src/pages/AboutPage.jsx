import { Compass, Layers, ShieldCheck, Users } from "lucide-react";
import { CTASection } from "../components/CTASection";
import { SectionHeading } from "../components/SectionHeading";

const PILLARS = [
  {
    title: "Real-World Civic Focus",
    description:
      "Communities, citizens, and organizations report grounded local challenges with severity, location, and population impact context.",
    icon: Compass,
  },
  {
    title: "Structured Mentorship",
    description:
      "Faculty mentors guide student teams from initial problem adoption through proposals, prototypes, and formal testing.",
    icon: Users,
  },
  {
    title: "Transparent Lifecycle",
    description:
      "Every initiative moves through clear milestones: verification, adoption, proposal review, prototype validation, and impact assessment.",
    icon: Layers,
  },
  {
    title: "Accountable Outcomes",
    description:
      "Test reports, review feedback, and final evaluations ensure solutions are practical, tested, and ready for real-world deployment.",
    icon: ShieldCheck,
  },
];

export function AboutPage() {
  return (
    <div className="page-section">
      <div className="container">
        <div className="about-hero">
          <SectionHeading
            eyebrow="About SolveSphere"
            title="Bridging real-world challenges and academic innovation"
            description="SolveSphere is a collaborative civic innovation platform where community problems become structured, mentored student engineering and research projects."
          />
        </div>

        <div className="two-col-grid about-story-grid">
          <div className="card">
            <h2>Why SolveSphere Exists</h2>
            <p>
              Across campuses and cities, two worlds often stay disconnected: communities
              dealing with urgent civic, environmental, and infrastructure challenges, and
              students eager to build meaningful, real-world solutions rather than throwaway
              class assignments.
            </p>
            <p>
              SolveSphere bridges that gap by giving reporters a structured channel to submit
              challenges, giving administrators tools to verify and prioritize them, and
              giving student teams a clear lifecycle to build under faculty mentorship.
            </p>
          </div>

          <div className="card">
            <h2>Vision &amp; Mission</h2>
            <p>
              <strong>Vision:</strong> A world where every local challenge has a clear path to
              collaborative, evidence-backed innovation.
            </p>
            <p>
              <strong>Mission:</strong> Empower students, faculty mentors, and civic
              contributors with a transparent workflow—from problem discovery and proposal
              review to prototype testing and measurable community impact.
            </p>
          </div>
        </div>

        <div className="about-pillars-section">
          <SectionHeading
            eyebrow="How We Collaborate"
            title="Built around four core principles"
          />
          <div className="two-col-grid">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="feature-card">
                  <div className="feature-card-top">
                    <span className="feature-icon-wrap">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        <CTASection
          title="Ready to collaborate on real-world impact?"
          description="Explore verified challenges or create an account to join a team and start building."
          primaryAction={{ label: "Explore Problems", to: "/problems" }}
          secondaryAction={{ label: "Create Account", to: "/register" }}
        />
      </div>
    </div>
  );
}
