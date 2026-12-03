import type { ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type IconName =
  | 'database'
  | 'text'
  | 'sliders'
  | 'layers'
  | 'storage'
  | 'box'
  | 'share'
  | 'clock'
  | 'shield'
  | 'user'
  | 'external'
  | 'refresh'
  | 'mail'

export type Block =
  | { type: 'p'; content: ReactNode }
  | { type: 'h3'; content: string }
  | { type: 'ul'; items: ReactNode[] }
  // Notes to yourself. They only show in development (see SHOW_DRAFT_NOTES
  // in privacy.tsx) and never reach the production site.
  | { type: 'draft'; label?: string; content: string; items?: string[]; after?: string }

export type DraftBlock = Extract<Block, { type: 'draft' }>

export type PolicySection = {
  id: string
  title: string
  icon: IconName
  blocks: Block[]
}

/* ------------------------------------------------------------------ */
/* Policy text: edit the wording here, not in the page component       */
/* ------------------------------------------------------------------ */

export const LAST_UPDATED = 'December 2, 2026'

export const INTRO: ReactNode[] = [
  <>
    This Privacy Policy explains how Sift (“Sift,” “we,” “our,” or “us”) handles information when
    you visit or use the Sift search engine <a href="https://siftsearch.xyz">siftsearch.xyz</a> and its
    related features (the “Service”).
  </>,
  <>
    Sift is an independent search engine. This policy describes the information that may be
    processed to operate search, maintain the Service, protect it from abuse, and provide features
    such as AI Overview.
  </>,
]

export const SECTIONS: PolicySection[] = [
  {
    id: 'information',
    title: 'Information We Process',
    icon: 'database',
    blocks: [
      {
        type: 'p',
        content:
          'The information processed depends on how you use Sift and which features are available.',
      },
      { type: 'h3', content: 'Search queries' },
      {
        type: 'p',
        content:
          'When you submit a search, Sift processes the query you enter to retrieve and rank relevant results. Query text may pass through Sift’s search backend and may be temporarily handled by infrastructure used to operate the Service.',
      },
      {
        type: 'p',
        content:
          'Search queries can sometimes contain personal information if you include it in the text. Please avoid entering sensitive or confidential information into search.',
      },
      { type: 'h3', content: 'Search and service data' },
      {
        type: 'p',
        content:
          'To return results and operate the Service, Sift may process technical or operational data such as:',
      },
      {
        type: 'ul',
        items: [
          'The search query and requested page or result settings.',
          'The time and status of a request.',
          'Error and diagnostic information.',
          'Basic request and device information made available by your browser or hosting infrastructure, such as IP address, user-agent, and referring page, where those are logged or processed.',
        ],
      },
    ],
  },
  {
    id: 'overview',
    title: 'AI Overview',
    icon: 'text',
    blocks: [
      {
        type: 'p',
        content:
          'If you use AI Overview, Sift processes your request to generate a summary based on relevant search results or retrieved content. Depending on the implementation, the query and selected source text may be sent to the AI model or service used to generate the overview.',
      },
      {
        type: 'p',
        content:
          'AI Overview is optional and may not be available for every query or at every time. Do not submit sensitive personal information in an AI Overview request.',
      },
    ],
  },
  {
    id: 'use',
    title: 'How We Use Information',
    icon: 'sliders',
    blocks: [
      { type: 'p', content: 'Sift may use processed information to:' },
      {
        type: 'ul',
        items: [
          'Provide search results and requested features.',
          'Generate AI Overview responses when requested.',
          'Maintain, troubleshoot, and improve the reliability of the Service.',
          'Detect, prevent, and investigate abuse, malicious requests, or technical issues.',
          'Understand operational performance, where appropriate data is available.',
          'Comply with applicable legal obligations.',
        ],
      },
      {
        type: 'p',
        content:
          'We do not describe any use for advertising or behavioral profiling here unless such a feature is actually implemented. If Sift introduces analytics, advertising, accounts, or other data uses, this policy should be updated before or when those features are launched.',
      },
    ],
  },
  {
    id: 'cache-indexing',
    title: 'Search Cache and Indexing',
    icon: 'layers',
    blocks: [
      {
        type: 'p',
        content:
          'Sift uses search infrastructure that may cache search responses to improve performance. Cached responses may be stored temporarily and may be invalidated when the search index changes or when the cache expires.',
      },
      {
        type: 'p',
        content:
          'Sift also maintains an index of web pages for search. Information collected from publicly accessible pages for indexing is different from information submitted by a person using the Service. If a page indexed by Sift contains personal information, that information may appear in search results or snippets until the relevant page is updated, removed from the source, or reprocessed by Sift.',
      },
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies and Similar Technologies',
    icon: 'storage',
    blocks: [
      {
        type: 'p',
        content:
          'Sift may use browser storage or similar technologies required to operate the Service, preserve settings, or support security and performance.',
      },
    ],
  },
  {
    id: 'third-party',
    title: 'Third-Party Services',
    icon: 'box',
    blocks: [
      {
        type: 'p',
        content:
          'Sift relies on third-party providers to host and operate parts of the Service. These providers may process information on Sift’s behalf to perform their services, subject to their own terms and applicable agreements.',
      },
      { type: 'p', content: 'Known project infrastructure includes:' },
      {
        type: 'ul',
        items: [
          <>
            <strong>Google Cloud Run</strong> — hosting the Sift backend.
          </>,
          <>
            <strong>MongoDB Atlas</strong> — database infrastructure.
          </>,
          <>
            <strong>Redis</strong> — caching infrastructure, where used by the deployed Service.
          </>,
          <>
            <strong>Groq</strong> — for AI Overview generation.
          </>,
        ],
      },
      {
        type: 'p',
        content:
          'Providers may process technical information necessary to deliver, secure, and maintain their services. Their own privacy policies and terms may also apply to their processing.',
      },
    ],
  },
  {
    id: 'sharing',
    title: 'Data Sharing and Disclosure',
    icon: 'share',
    blocks: [
      { type: 'p', content: 'Sift does not sell personal information.' },
      { type: 'p', content: 'Information may be disclosed when reasonably necessary:' },
      {
        type: 'ul',
        items: [
          'To infrastructure and service providers that help operate Sift.',
          'To protect the Service, users, or the public from abuse, security threats, or unlawful activity.',
          'To comply with applicable law, legal process, or valid governmental requests.',
          'In connection with a business or ownership change, if applicable and subject to appropriate safeguards.',
        ],
      },
      {
        type: 'p',
        content:
          'Sift does not share information with third parties for their independent advertising purposes unless this policy is updated to explain that practice.',
      },
    ],
  },
  {
    id: 'retention',
    title: 'Data Retention',
    icon: 'clock',
    blocks: [
      {
        type: 'p',
        content:
          'Sift retains information only for as long as reasonably necessary for the purposes described in this policy, subject to operational needs and legal obligations.',
      },
      {
        type: 'p',
        content:
          'Retention periods may differ by type of information. For example, cached search responses may expire automatically, while security or diagnostic logs may be retained for a different period.',
      },
    ],
  },
  {
    id: 'security',
    title: 'Security',
    icon: 'shield',
    blocks: [
      {
        type: 'p',
        content:
          'We use reasonable technical and organizational measures intended to protect the Service and the information processed through it. No online service or method of storage or transmission can be guaranteed to be completely secure.',
      },
      {
        type: 'p',
        content: (
          <>
            If you believe you have identified a security issue affecting Sift, contact us at{' '}
            <strong>privacy@siftsearch.xyz</strong>.
          </>
        ),
      },
    ],
  },
  {
    id: 'your-choices',
    title: 'Your Privacy Choices and Rights',
    icon: 'user',
    blocks: [
      {
        type: 'p',
        content:
          'Depending on your location and applicable law, you may have rights regarding personal information, such as requesting access, correction, deletion, or information about how it is processed.',
      },
      {
        type: 'p',
        content: (
          <>
            To make a privacy request, contact <strong>privacy@siftsearch.xyz</strong>. We may need
            to verify a request before acting on it and may be unable to fulfill requests where an
            exception under applicable law applies.
          </>
        ),
      },
      {
        type: 'p',
        content:
          'Because Sift may not offer user accounts, we may not be able to associate a request with a particular person unless you provide enough information to identify the relevant data. Please do not send passwords, government identification numbers, or other unnecessary sensitive information in a privacy request.',
      },
    ],
  },
  {
    id: 'external-sites',
    title: 'External Websites',
    icon: 'external',
    blocks: [
      {
        type: 'p',
        content:
          'Search results may link to websites operated by third parties. Sift does not control those websites and is not responsible for their privacy practices, content, or security. When you visit an external website, its own privacy policy and terms apply.',
      },
    ],
  },
  {
    id: 'changes',
    title: 'Changes to This Privacy Policy',
    icon: 'refresh',
    blocks: [
      {
        type: 'p',
        content:
          'We may update this Privacy Policy as Sift changes or as operational, legal, or technical requirements evolve. When we make changes, we will update the “Last updated” date on this page. Your continued use of the Service after an updated policy is published is subject to the revised policy, to the extent permitted by law.',
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Us',
    icon: 'mail',
    blocks: [
      {
        type: 'p',
        content: 'For questions or requests about this Privacy Policy, contact:',
      },
      {
        type: 'p',
        content: (
          <>
            Email: <strong>privacy@siftsearch.xyz</strong>
            <br />
            Website: <a href="https://siftsearch.xyz">https://siftsearch.xyz</a>
          </>
        ),
      },
    ],
  },
]