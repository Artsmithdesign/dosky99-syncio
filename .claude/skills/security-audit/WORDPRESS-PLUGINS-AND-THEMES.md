# WordPress Plugin and Theme Hunting

#### When to use this file

Reach for this file when the target is a WordPress plugin, theme, mu-plugin, or a site codebase that registers its own hooks: `add_action`/`add_filter`, `wp_ajax_*` and `wp_ajax_nopriv_*` handlers, `admin_post_*` handlers, `register_rest_route`, shortcodes, Gutenberg blocks, settings pages, custom post types, cron events, or direct `$wpdb` queries. Typical signals are a plugin header comment (`Plugin Name:`), a theme `style.css` header, `functions.php`, or files that call `defined( 'ABSPATH' )`.

Use alongside `ATTACK-CLASSES.md`. This file covers WordPress-specific trust boundaries: roles and capabilities, nonces, the AJAX/REST/admin-post entry points, `$wpdb`, the sanitize/escape API, the options and meta stores, uploads, and plugin-to-plugin hooks. Use `CLIENT-SIDE.md` for block-editor and front-end JavaScript sinks, `SUPPLY-CHAIN-AND-RELEASE.md` for update servers, licensing checks, and bundled vendor libraries, and `WEB-PROTOCOL-AND-AUTH.md` for custom login, OAuth, or JWT flows layered on WordPress.

## Core discipline (include in every agent prompt for this domain)

```
- WordPress has two independent controls: capabilities (current_user_can, permission_callback) decide WHO may act, and nonces (check_admin_referer, check_ajax_referer, wp_verify_nonce, REST X-WP-Nonce) only prove intent against CSRF. A nonce is never an authorization check, and a capability check is never CSRF protection. Evaluate both for every state change.
- Name the lowest role that reaches the path: unauthenticated visitor, subscriber, contributor, author, editor, administrator, or super admin on multisite. Subscriber is the default role on open-registration sites and must be treated as a realistic attacker. is_admin() only means "this is an admin-area request" (admin-ajax.php counts) and is not a privilege check.
- Map the entry point to its real exposure: wp_ajax_nopriv_* and admin_post_nopriv_* run for logged-out users; wp_ajax_* and admin_post_* run for ANY logged-in user; REST routes are public unless permission_callback denies; shortcodes and block render callbacks run with attacker-authored attributes for anyone who can write post content.
- Trace input to sink with WordPress semantics: $_GET/$_POST/$_REQUEST/$_COOKIE/$_SERVER and WP_REST_Request params are attacker-controlled and arrive slashed (wp_unslash). Sanitization on input (sanitize_text_field, absint, sanitize_key) does not replace context escaping on output (esc_html, esc_attr, esc_url, esc_js, wp_kses). $wpdb->prepare protects values but not identifiers, ORDER BY, LIMIT, or IN() lists built by string concatenation.
- Administrator-to-administrator issues on single-site installs (admins already hold unfiltered_html and can edit plugins) are usually not findings. They become findings when DISALLOW_UNFILTERED_HTML, DISALLOW_FILE_EDIT, or multisite removes that power, or when a lower role reaches the same path.
- Use `confirmed` only with a complete source trace from the hook registration to the sink, the reaching role, and bounded local evidence against a disposable local WordPress install. Use `needs_validation` when site configuration, another plugin, a role editor, or hosting behavior decides reachability.
```

## Authorization and request-integrity attack classes (subagent_type: `general`)

**Missing or wrong capability check**
A state-changing or data-returning handler (AJAX, admin-post, REST, `admin_init`, `init`, `template_redirect`, settings save) performs its action without `current_user_can()` for the right capability, or checks a capability that the reaching role already holds (`read`, `edit_posts`) for an admin-level action. Check object-level capabilities too: `edit_post`, `delete_post`, `edit_user`, and `promote_user` must receive the object ID being acted on. A check that only appears in the admin menu registration does not protect the handler.

**Logged-in-any-role AJAX and admin-post exposure**
A `wp_ajax_{action}` or `admin_post_{action}` handler assumes its caller is an administrator because the button lives on an admin page. Any authenticated user can call `admin-ajax.php?action=...` directly. Require the handler body to enforce the capability itself.

**Unauthenticated nopriv exposure**
A `wp_ajax_nopriv_*` or `admin_post_nopriv_*` handler, or a hook on `init`, `wp_loaded`, `parse_request`, or `template_redirect` that reads request parameters, changes options, users, posts, files, or remote state, or returns private data, for logged-out visitors. Public read-only behavior that is intended for visitors is not a finding.

**REST route permission callback**
`register_rest_route` with no `permission_callback`, with `'__return_true'`, or with a callback that checks only `is_user_logged_in()` while the route edits, deletes, exports, or reveals non-public data. Also check that the callback authorizes the specific object in the URL, that `args` validation does not substitute for authorization, and that custom routes do not bypass the core REST controllers' own `*_permissions_check` logic.

**Missing or misused nonce (CSRF)**
A state change reachable by a logged-in privileged victim lacks `check_admin_referer`, `check_ajax_referer`, or `wp_verify_nonce`, or verifies it in a way that fails open: ignoring the return value of `wp_verify_nonce`, passing `false` as the third `check_ajax_referer` argument without acting on the result, verifying only when the nonce parameter is present, or using one generic action string shared with a lower-privilege form. REST requests using cookie authentication need the `wp_rest` nonce; a custom route that accepts cookie auth through another path must not skip it. GET requests that mutate state are suspect.

**Privilege escalation through user and role writes**
Registration, profile-update, or user-meta handlers let the caller set `role`, `wp_capabilities`, `{$wpdb->prefix}capabilities` meta, `user_level`, or another user's ID; `wp_insert_user`/`wp_update_user`/`update_user_meta` receive attacker-chosen keys; or `add_cap`/`set_role` run on a path a low role reaches. Include password-reset and email-change flows that skip key or ownership verification.

**Option and settings tampering**
`update_option`, `update_site_option`, or `update_post_meta` with an attacker-controlled option NAME (not only value), letting a caller rewrite `users_can_register`, `default_role`, `siteurl`, `home`, `active_plugins`, or another plugin's secret. Also settings registered with `register_setting` whose sanitize callback is missing on a page a lower role can submit.

## Injection and output attack classes (subagent_type: `general`)

**SQL injection through $wpdb**
`$wpdb->query`, `get_results`, `get_row`, `get_var`, or `get_col` built with interpolated request data, or `$wpdb->prepare` used with the query string itself concatenated from input. `prepare` does not protect table or column names, `ORDER BY`/`ASC|DESC`, `LIMIT`/`OFFSET`, or `IN()` lists assembled with `implode`. `esc_sql()` alone is insufficient for unquoted contexts. Also check `WP_Query`/`get_posts` args such as `orderby`, `meta_key`, and `meta_query` built from raw input, and `$wpdb->prepare` calls whose placeholder count does not match arguments.

**Stored and reflected XSS**
Request data, post meta, options, user meta, comment fields, or remote API responses echoed without the escaping function that matches the context: `esc_html` for text, `esc_attr` for attributes, `esc_url` for URLs, `esc_js`/`wp_json_encode` for inline scripts, `wp_kses`/`wp_kses_post` for allowed HTML. `sanitize_text_field` at save time does not make attribute or URL output safe. Highest-value targets: admin-area screens rendering data a subscriber or visitor can store (contact-form entries, chat logs, order notes, WhatsApp/SMS message bodies), shortcode and block attributes rendered by contributors, and `add_query_arg`/`remove_query_arg` output echoed without `esc_url`.

**Shortcode and block attribute abuse**
A shortcode handler or dynamic block `render_callback` trusts attributes from post content: echoes them unescaped, uses them as file paths, post IDs to private content, SQL fragments, remote URLs, or callable names. Contributors and authors can place shortcodes; on some sites so can commenters or form submitters if content is passed through `do_shortcode`.

**PHP object injection**
`unserialize()` or `maybe_unserialize()` on request data, cookies, imported files, or remote responses, or on option/meta values an attacker can write in raw form. Require a reachable write plus a plausible gadget (from core, the target, or a declared dependency) or state the missing gadget as the `needs_validation` fact.

**Code and command execution sinks**
`eval`, `assert`, `create_function`, `call_user_func`/`call_user_func_array` with attacker-chosen callables, dynamic `include`/`require` paths, `extract()` on request arrays, `preg_replace` with the `/e` modifier on legacy PHP, `system`/`exec`/`shell_exec`/`passthru`/`proc_open`, and `do_action`/`apply_filters` with attacker-chosen hook names that reach privileged callbacks.

## File, upload, and remote-request attack classes (subagent_type: `general`)

**Arbitrary file upload**
Upload handling via `move_uploaded_file` or custom code that skips `wp_handle_upload`/`media_handle_upload`, or that passes `'test_type' => false`, trusts the client MIME type or extension, or allows `.php`, `.phtml`, `.phar`, `.svg` (stored XSS), or double extensions into a web-served directory. Check `upload_mimes` filters that widen allowed types and destinations under `wp-content/uploads` without an `.htaccess`/server rule (note server config as `needs_validation`).

**Arbitrary file read, write, and delete**
`file_get_contents`, `readfile`, `fopen`, `unlink`, `file_put_contents`, `WP_Filesystem` methods, `copy`, or `rename` with paths from request data, enabling traversal to `wp-config.php`, `.htaccess`, or plugin files. Deleting `wp-config.php` is a known takeover path (it re-triggers the installer). Check `validate_file()`, `realpath` containment, and `sanitize_file_name` usage.

**Server-side request forgery**
`wp_remote_get`/`wp_remote_post`/`wp_remote_request`, `download_url`, `wp_safe_remote_*` misuse, or cURL/`file_get_contents` with attacker-controlled URLs. `wp_safe_remote_*` and `wp_http_validate_url` reject internal hosts by default; plain `wp_remote_*` does not. Include webhook-test buttons, image importers, link-preview features, and gateway URL settings a lower role can change.

**Direct file access**
PHP files under the plugin directory that execute logic when requested directly (no `defined( 'ABSPATH' ) || exit;` guard) and perform actions, include other files, or reveal paths and data. A file that only defines classes or functions with no side effects is a hardening note, not a finding.

## Secrets, data exposure, and integration attack classes (subagent_type: `research`)

**Exposed credentials and API keys**
Third-party secrets (payment keys, SMTP passwords, WhatsApp/SMS gateway tokens, OAuth client secrets, license keys) stored in options and then: printed into page source, localized to front-end scripts via `wp_localize_script`/`wp_add_inline_script`, returned by an AJAX or REST endpoint a low role reaches, included in debug logs under `wp-content`, or exported in a settings-export feature. Storage in the options table alone is normal and not a finding.

**Information disclosure**
Endpoints or handlers that return user emails, phone numbers, private post content, order data, message history, or other users' data to a caller who should not see it; user enumeration beyond core's known behavior; verbose errors or `var_dump`/`print_r` left in responses; debug or log files written to web-accessible paths.

**Inbound webhook and callback trust**
Endpoints that receive callbacks from an external service (payment gateways, messaging gateways, CRMs) and act on them without verifying a signature, shared secret, or source, letting anyone forge "message received", "payment completed", or "status changed" events. Check timing-safe comparison (`hash_equals`) and replay protection where the action is valuable.

**Multisite boundary**
On multisite, handlers that switch blogs (`switch_to_blog`) or read/write network options using a caller-supplied site ID without `current_user_can_for_site`/super-admin checks, letting a site admin affect another site or the network.

## Universal moves (apply across the above)

- Inventory every entry point first: grep for `add_action( 'wp_ajax`, `wp_ajax_nopriv`, `admin_post`, `register_rest_route`, `add_shortcode`, `register_block_type`, `add_menu_page`/`add_submenu_page` callbacks, and handlers on `init`/`admin_init`/`template_redirect` that read `$_GET`/`$_POST`/`$_REQUEST`. Record for each: lowest reaching role, capability check, nonce check, and sinks reached.
- For each sink (`$wpdb`, `echo`/`printf`, `update_option`, file functions, `wp_remote_*`, `unserialize`, `do_shortcode`), trace backward to the entry inventory rather than only reading forward from handlers.
- Remember `admin_init` fires for `admin-ajax.php` and `admin-post.php` requests, including logged-out ones, so handlers hooked there that act on request data are reachable without logging in.
- Test locally only: a disposable WordPress install on loopback with dummy users for each role, the plugin's own fixtures, and no connection to live gateways or production sites.

## Validation rules (apply before reporting ANY finding here)

1. Cite the hook registration, the handler, the lowest role or anonymous visitor that reaches it, the missing or wrong control, the sink, and the concrete outcome (data read, setting changed, account escalated, code executed).
2. For CSRF, show the state change, the privileged victim role, and that no valid nonce or equivalent origin check blocks a cross-site request. Do not report CSRF on read-only or idempotent actions.
3. For XSS, show the storing or reflecting role, the rendering context and missing escape, and who views it. Admin-only storage rendered to admins on a site with `unfiltered_html` is not a finding.
4. For SQL injection, show the exact interpolated fragment and why `prepare` (or its absence) does not neutralize it in that position.
5. Return `confirmed` only with a complete trace and bounded evidence from a local disposable install. Return `needs_validation` with the exact configuration fact (open registration, a role-editor plugin, server upload rules, multisite, `DISALLOW_UNFILTERED_HTML`) that decides reachability.
