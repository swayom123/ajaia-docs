import { PrismaClient, ShareRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const alice = await prisma.user.upsert({
    where: { email: "alice@ajaia.test" },
    update: { name: "Alice", avatarColor: "#1a73e8" },
    create: {
      id: "user-alice",
      name: "Alice",
      email: "alice@ajaia.test",
      avatarColor: "#1a73e8",
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@ajaia.test" },
    update: { name: "Bob", avatarColor: "#0f9d58" },
    create: {
      id: "user-bob",
      name: "Bob",
      email: "bob@ajaia.test",
      avatarColor: "#0f9d58",
    },
  });

  const charlie = await prisma.user.upsert({
    where: { email: "charlie@ajaia.test" },
    update: { name: "Charlie", avatarColor: "#f4b400" },
    create: {
      id: "user-charlie",
      name: "Charlie",
      email: "charlie@ajaia.test",
      avatarColor: "#f4b400",
    },
  });

  await prisma.document.upsert({
    where: { id: "doc-q4-roadmap" },
    update: {},
    create: {
      id: "doc-q4-roadmap",
      title: "Q4 Product Roadmap",
      ownerId: alice.id,
      content: [
        "<h1>Q4 Product Roadmap</h1>",
        "<p>Key milestones for our collaborative document workspace:</p>",
        "<ul>",
        "<li><p><strong>Editor reliability:</strong> Debounced autosave with clear status feedback.</p></li>",
        "<li><p><strong>Access control:</strong> Owner, editor, and viewer permissions enforced on every route.</p></li>",
        "<li><p><strong>File import:</strong> Clean Markdown and plain-text ingestion up to 2MB.</p></li>",
        "</ul>",
        "<h2>Open Questions</h2>",
        "<p>Review rollout timeline with Bob before Friday's sync.</p>",
      ].join(""),
      shares: {
        create: [
          { userId: bob.id, role: ShareRole.editor },
          { userId: charlie.id, role: ShareRole.viewer },
        ],
      },
    },
  });

  await prisma.document.upsert({
    where: { id: "doc-onboarding-checklist" },
    update: {},
    create: {
      id: "doc-onboarding-checklist",
      title: "Engineering Onboarding Checklist",
      ownerId: alice.id,
      content: [
        "<h1>Engineering Onboarding Checklist</h1>",
        "<p>Welcome to the team! Complete these steps during your first week:</p>",
        "<ol>",
        "<li><p>Set up local PostgreSQL and run <code>npx prisma db push</code>.</p></li>",
        "<li><p>Seed sample users and documents.</p></li>",
        "<li><p>Verify role-based access using the header user switcher.</p></li>",
        "</ol>",
      ].join(""),
      shares: {
        create: [{ userId: charlie.id, role: ShareRole.viewer }],
      },
    },
  });

  await prisma.document.upsert({
    where: { id: "doc-design-notes" },
    update: {},
    create: {
      id: "doc-design-notes",
      title: "API & Authz Architecture Notes",
      ownerId: bob.id,
      content: [
        "<h1>API &amp; Authz Architecture Notes</h1>",
        "<p>All document endpoints validate session identity via an <u>HttpOnly cookie</u> and enforce permissions through <code>src/lib/authz.ts</code>.</p>",
        "<p>Owners have full control; editors can rename and edit content; viewers have read-only access.</p>",
      ].join(""),
      shares: {
        create: [{ userId: alice.id, role: ShareRole.editor }],
      },
    },
  });

  console.log("Seeded users and sample documents:", {
    users: [alice.email, bob.email, charlie.email],
  });
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
