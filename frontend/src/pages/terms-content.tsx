import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type IconName =
  | 'info'
  | 'check'
  | 'user'
  | 'search'
  | 'checklist'
  | 'ban'
  | 'globe'
  | 'text'
  | 'book'
  | 'external'
  | 'activity'
  | 'alert'
  | 'briefcase'
  | 'shield'
  | 'power'
  | 'refresh'
  | 'mail'

export type Block =
  | { type: 'p'; content: ReactNode }
  | { type: 'h3'; content: string }
  | { type: 'ul'; items: ReactNode[] }
  // Notes to yourself. They only show in development (see SHOW_DRAFT_NOTES
  // in terms.tsx) and never reach the production site.
  | { type: 'draft'; label?: string; content: string; items?: string[]; after?: string }

export type DraftBlock = Extract<Block, { type: 'draft' }>

export type TermsSection = {
  id: string
  title: string
  icon: IconName
  blocks: Block[]
}

/* ------------------------------------------------------------------ */
/* Terms text: edit the wording here, not in the page component        */
/* ------------------------------------------------------------------ */

export const LAST_UPDATED = 'December 2, 2026'

export const INTRO: ReactNode[] = [
  <>
    Welcome to Sift. These Terms of Service (“Terms”) apply to your access to and use of Sift, an
    independent search engine available at <a href="https://siftsearch.xyz">siftsearch.xyz</a>,
    including its search features and AI Overview (collectively, the “Service”).
  </>,
  <>
    By accessing or using Sift, you agree to these Terms.
  </>,
]

export const SECTIONS: TermsSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    icon: 'info',
    blocks: [
      {
        type: 'p',
        content:
          'Sift provides a search experience that helps users discover information from webpages indexed by Sift. These Terms describe the conditions for using the Service.',
      },
    ],
  },
  {
    id: 'acceptance',
    title: 'Acceptance of Terms',
    icon: 'check',
    blocks: [
      {
        type: 'p',
        content: (
          <>
            By using Sift, you confirm that you have read and agree to these Terms and our{' '}
            <Link to="/privacy">Privacy Policy</Link>. If you use Sift on behalf of an
            organization, you confirm that you are authorized to accept these Terms on its behalf.
          </>
        ),
      },
    ],
  },
  {
    id: 'eligibility',
    title: 'Eligibility',
    icon: 'user',
    blocks: [
      {
        type: 'p',
        content:
          'You may use Sift only if you are legally permitted to do so under applicable law. If you are not legally able to agree to these Terms, you may use the Service only with any required permission or supervision from a parent, guardian, or other legally authorized person.',
      },
    ],
  },
  {
    id: 'service',
    title: 'Description of the Service',
    icon: 'search',
    blocks: [
      {
        type: 'p',
        content:
          'Sift provides web search functionality that retrieves and ranks information from pages in its search index. The Service may include features such as search operators, snippets, pagination, and AI-generated summaries.',
      },
      {
        type: 'p',
        content:
          'We may add, change, or remove features as Sift develops. Some features may be unavailable at times or may be subject to separate limits.',
      },
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use',
    icon: 'checklist',
    blocks: [
      {
        type: 'p',
        content:
          'You agree to use Sift responsibly and in compliance with these Terms and applicable law. You may use the Service for personal, educational, research, and other lawful purposes.',
      },
      {
        type: 'p',
        content:
          'You must not use Sift in a way that harms the Service, interferes with other users, or violates the rights of others.',
      },
    ],
  },
  {
    id: 'prohibited',
    title: 'Prohibited Activities',
    icon: 'ban',
    blocks: [
      { type: 'p', content: 'When using Sift, you must not:' },
      {
        type: 'ul',
        items: [
          'Attempt to disrupt, overload, or interfere with the Service or its infrastructure.',
          'Access systems, data, or accounts without authorization.',
          'Probe, scan, or test the Service for vulnerabilities without permission.',
          'Bypass rate limits, security measures, or other technical restrictions.',
          'Use automated requests in a way that places unreasonable load on Sift or affects its availability.',
          'Use the Service to distribute malware, conduct fraud, or facilitate unlawful activity.',
          'Misrepresent Sift’s results or AI-generated content as your own verified findings.',
          'Use the Service in a way that infringes intellectual property, privacy, or other rights.',
        ],
      },
      {
        type: 'p',
        content:
          'We may take reasonable steps to protect Sift from misuse, including limiting requests or blocking access.',
      },
    ],
  },
  {
    id: 'search-results',
    title: 'Search Results and Third-Party Content',
    icon: 'globe',
    blocks: [
      {
        type: 'p',
        content:
          'Sift indexes webpages and presents search results, which may include titles, links, and snippets. Search results are provided to help you find information; they are not endorsements of the linked websites or their content.',
      },
      {
        type: 'p',
        content:
          'Webpages may change, become unavailable, or contain inaccurate, incomplete, offensive, or harmful information. Sift does not control the content of independently operated websites and cannot guarantee that search results are current, complete, or accurate.',
      },
      {
        type: 'p',
        content:
          'You are responsible for evaluating information and deciding whether to visit or rely on an external webpage.',
      },
    ],
  },
  {
    id: 'ai-overview',
    title: 'AI Overview',
    icon: 'text',
    blocks: [
      {
        type: 'p',
        content:
          'Sift may provide AI-generated summaries based on a search query and relevant indexed content. AI Overview is provided for general informational purposes and may be inaccurate, incomplete, outdated, or misleading.',
      },
      {
        type: 'p',
        content:
          'AI Overview is not professional advice, including legal, medical, financial, or other specialized advice. You should verify important information using original sources and qualified professionals where appropriate.',
      },
      {
        type: 'p',
        content: 'AI Overview may be unavailable, limited, or changed at any time.',
      },
    ],
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property',
    icon: 'book',
    blocks: [
      {
        type: 'p',
        content:
          'Sift’s original software, design, branding, and other materials created by Sift are owned by Sift or its licensors and are protected by applicable intellectual property laws.',
      },
      {
        type: 'p',
        content:
          'You may use the Service as permitted by these Terms. These Terms do not transfer ownership of Sift’s intellectual property to you.',
      },
      {
        type: 'p',
        content:
          'Content appearing in search results belongs to its respective owners. Indexing or displaying a link or snippet does not transfer ownership of that content to Sift or to users.',
      },
    ],
  },
  {
    id: 'third-party',
    title: 'Third-Party Websites and Services',
    icon: 'external',
    blocks: [
      {
        type: 'p',
        content:
          'Sift may link to or rely on third-party websites and services. Those third parties operate independently and may have their own terms, policies, and practices.',
      },
      {
        type: 'p',
        content:
          'Sift is not responsible for third-party websites, products, services, or content. Your use of third-party websites is at your own discretion and subject to their applicable terms.',
      },
    ],
  },
  {
    id: 'availability',
    title: 'Service Availability',
    icon: 'activity',
    blocks: [
      {
        type: 'p',
        content:
          'We aim to keep Sift available and working, but we do not guarantee that the Service will be uninterrupted, error-free, secure, or available at all times.',
      },
      {
        type: 'p',
        content:
          'Sift may experience downtime, maintenance, technical issues, changes, or feature limitations. We may modify, suspend, or discontinue all or part of the Service when reasonably necessary.',
      },
    ],
  },
  {
    id: 'warranties',
    title: 'Disclaimer of Warranties',
    icon: 'alert',
    blocks: [
      {
        type: 'p',
        content:
          'To the extent permitted by applicable law, Sift is provided on an “as is” and “as available” basis. We make no guarantees that search results, indexed content, or AI Overview will be accurate, complete, reliable, suitable for a particular purpose, or continuously available.',
      },
      {
        type: 'p',
        content:
          'Nothing in these Terms excludes any warranty or right that cannot be excluded under applicable law.',
      },
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of Liability',
    icon: 'briefcase',
    blocks: [
      {
        type: 'p',
        content:
          'To the extent permitted by applicable law, Sift and its operators will not be liable for indirect, incidental, special, consequential, or punitive damages, or for loss of data, profits, goodwill, or other intangible losses arising from or related to your use of, or inability to use, the Service.',
      },
      {
        type: 'p',
        content:
          'Nothing in these Terms limits liability where such limitation is prohibited by applicable law. Your statutory rights remain unaffected.',
      },
    ],
  },
  {
    id: 'indemnification',
    title: 'Indemnification',
    icon: 'shield',
    blocks: [
      {
        type: 'p',
        content:
          'To the extent permitted by applicable law, you agree to be responsible for claims, liabilities, damages, and reasonable expenses arising from your unlawful use of the Service, your violation of these Terms, or your infringement of another person’s rights.',
      },
      {
        type: 'p',
        content:
          'This section does not apply to the extent a claim is caused by Sift’s own unlawful conduct or where such responsibility cannot legally be transferred to you.',
      },
    ],
  },
  {
    id: 'termination',
    title: 'Suspension and Termination',
    icon: 'power',
    blocks: [
      {
        type: 'p',
        content:
          'We may restrict, suspend, or terminate access to Sift if we reasonably believe that you have violated these Terms, misused the Service, created a security risk, or caused harm to Sift or others.',
      },
      {
        type: 'p',
        content:
          'You may stop using Sift at any time. Sections that by their nature should continue after use ends, including intellectual property, disclaimers, and limitations of liability, will continue to apply to the extent permitted by law.',
      },
    ],
  },
  {
    id: 'changes',
    title: 'Changes to These Terms',
    icon: 'refresh',
    blocks: [
      {
        type: 'p',
        content:
          'We may update these Terms as Sift’s features, operations, or legal requirements change. The updated Terms will be published on this page with a revised “Last updated” date.',
      },
      {
        type: 'p',
        content:
          'Your continued use of Sift after updated Terms are published indicates your acceptance of the revised Terms, to the extent permitted by applicable law.',
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    icon: 'mail',
    blocks: [
      { type: 'p', content: 'If you have questions about these Terms, contact:' },
      {
        type: 'p',
        content: (
          <>
            <strong>Sift</strong>
            <br />
            Website: <a href="https://siftsearch.xyz">https://siftsearch.xyz</a>
            <br />
            X: <a href='https://x.com/thaseenabbut'>@thaseenabbut</a>
          </>
        ),
      },
    ],
  },
]