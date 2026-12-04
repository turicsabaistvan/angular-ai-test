Audit `src/` and `infra/` for security issues in an Angular + Terraform codebase:
- Check for exposed secrets, missing input validation, unsafe SQL/API queries, unsafe Angular DOM/template sinks (`bypassSecurityTrust*`, unvalidated external HTML/URLs), or overly permissive firewall/CORS/IAM rules.
- Summarize findings by severity and propose exact code and Terraform fixes.
