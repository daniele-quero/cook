// Helper condiviso e generico per pubblicare un trace JSON come commit + Pull Request su
// GitHub tramite la Content API. Estratto per la nuova funzionalita' "Proponi una ricetta"
// (route /api/recipe-suggestion), che non ha una chiave di raggruppamento naturale (nessuno
// slug) e quindi non ha bisogno della logica di "trova o riusa una PR aperta" gia' presente
// in webapp/src/app/api/complete/route.ts (findOpenSignalPullRequest, findSignalBranch,
// isChatSignalBranchForRecipe, ecc.): ogni chiamata qui crea sempre un branch e una PR
// dedicati. Per questo NON sostituisce writeChatSignalToGithub in /api/complete: quella
// funzione resta volutamente autonoma per non introdurre rischio di regressione sui suoi
// test gia' esistenti, che coprono una macchina a stati piu' complessa (riuso branch/PR).
// Questo modulo copre solo il sottoinsieme di passi comune a entrambi i flussi: leggere il
// default_branch, creare un branch da un ref, scrivere un file via PUT contents, aprire una
// Pull Request.

const GITHUB_CONTENT_API_BASE = "https://api.github.com/repos";

export type GithubTracePublishStep =
  | "repository"
  | "base_ref"
  | "create_branch"
  | "write_trace"
  | "create_pull_request";

export type GithubTracePublishResult =
  | {
      status: "persisted";
      reason: null;
      path: string;
      github_status: number;
      branch: string;
      pull_request_url: string;
    }
  | {
      status: "failed";
      reason: string;
      path: string;
      github_status: number | null;
      step: GithubTracePublishStep;
      branch?: string;
    };

export type GithubTracePublishInput = {
  pat: string;
  repo: string;
  /** Path del file nel repository, relativo alla root (es. "webapp/recipes/chat-traces/..."). */
  path: string;
  /** Oggetto JSON-serializzabile scritto integralmente come contenuto del file. */
  payload: unknown;
  branchName: string;
  commitMessage: string;
  pullRequestTitle: string;
  pullRequestBody: string;
};

function isValidCommitSha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

/**
 * Crea un branch dal default_branch del repository, scrive un file JSON su quel branch e apre
 * una Pull Request verso il default_branch. Nessun riuso di branch/PR esistenti: ogni chiamata
 * produce sempre una nuova coppia branch+PR, a carico del chiamante garantire l'unicita' di
 * `branchName` (es. includendo un suffisso casuale/hash).
 */
export async function publishJsonTraceAsPullRequest(
  input: GithubTracePublishInput,
): Promise<GithubTracePublishResult> {
  const { pat, repo, path, payload, branchName, commitMessage, pullRequestTitle, pullRequestBody } = input;
  const api = `${GITHUB_CONTENT_API_BASE}/${repo}`;
  const headers = {
    Authorization: `Bearer ${pat}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  };

  let step: GithubTracePublishStep = "repository";
  const failed = (reason: string, github_status: number | null): GithubTracePublishResult => ({
    status: "failed",
    reason,
    path,
    github_status,
    step,
  });

  try {
    const repository = await fetch(api, { headers });
    if (!repository.ok) return failed("github_http_error", repository.status);
    const repositoryData: unknown = await repository.json();
    const base = (repositoryData as { default_branch?: unknown } | null)?.default_branch;
    if (typeof base !== "string" || !base) return failed("github_invalid_response", repository.status);

    step = "base_ref";
    const reference = await fetch(`${api}/git/ref/heads/${encodeURIComponent(base)}`, { headers });
    if (!reference.ok) return failed("github_http_error", reference.status);
    const referenceData: unknown = await reference.json();
    const sha = (referenceData as { object?: { sha?: unknown } } | null)?.object?.sha;
    if (!isValidCommitSha(sha)) return failed("github_invalid_response", reference.status);

    step = "create_branch";
    const createdBranch = await fetch(`${api}/git/refs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha }),
    });
    if (!createdBranch.ok) return failed("github_http_error", createdBranch.status);

    step = "write_trace";
    const content = Buffer.from(JSON.stringify(payload, null, 2), "utf-8").toString("base64");
    const writtenTrace = await fetch(`${api}/contents/${path}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ message: commitMessage, content, branch: branchName }),
    });
    if (!writtenTrace.ok) return failed("github_http_error", writtenTrace.status);

    step = "create_pull_request";
    const pullRequest = await fetch(`${api}/pulls`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        title: pullRequestTitle,
        head: branchName,
        base,
        body: pullRequestBody,
      }),
    });
    if (!pullRequest.ok) return failed("github_http_error", pullRequest.status);
    const pullRequestData: unknown = await pullRequest.json();
    const url = (pullRequestData as { html_url?: unknown } | null)?.html_url;
    if (typeof url !== "string" || !url.startsWith(`https://github.com/${repo}/pull/`)) {
      return failed("github_invalid_response", pullRequest.status);
    }

    return {
      status: "persisted",
      reason: null,
      path,
      github_status: pullRequest.status,
      branch: branchName,
      pull_request_url: url,
    };
  } catch (error) {
    return {
      status: "failed",
      reason: error instanceof SyntaxError ? "github_invalid_response" : "github_network_error",
      path,
      github_status: null,
      step,
      branch: branchName,
    };
  }
}
