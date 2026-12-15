<?php
declare(strict_types=1);

/**
 * Allow-list HTML cleaner for course descriptions and policy pages.
 * Keeps basic formatting, drops every attribute except safe link targets, removes scripts and styles.
 */
function clean_html(string $html): string
{
    $allowed = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5', 'h6',
                'a', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'blockquote'];
    $rename = ['h1' => 'h2'];
    $drop = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea', 'noscript', 'svg', 'math', 'img', 'video', 'audio'];

    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="UTF-8"><div id="__root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
    libxml_clear_errors();
    $root = $doc->getElementById('__root');
    if (!$root) return '';

    $walk = function (DOMNode $node) use (&$walk, $doc, $allowed, $rename, $drop): void {
        for ($child = $node->firstChild; $child !== null; $child = $next) {
            $next = $child->nextSibling;
            if ($child instanceof DOMComment || $child instanceof DOMProcessingInstruction) { $node->removeChild($child); continue; }
            if (!($child instanceof DOMElement)) continue;
            $tag = strtolower($child->nodeName);
            if (in_array($tag, $drop, true)) { $node->removeChild($child); continue; }
            $walk($child);
            $target = $rename[$tag] ?? $tag;
            if (!in_array($target, $allowed, true)) {
                // unwrap: keep children, drop the tag (div, span, font...)
                while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                $node->removeChild($child);
                continue;
            }
            $href = $target === 'a' ? trim($child->getAttribute('href')) : '';
            $clean = $doc->createElement($target);
            while ($child->firstChild) $clean->appendChild($child->firstChild);
            if ($target === 'a' && preg_match('#^(https?://|mailto:|tel:|/)#i', $href)) {
                $clean->setAttribute('href', $href);
                if (preg_match('#^https?://#i', $href)) { $clean->setAttribute('target', '_blank'); $clean->setAttribute('rel', 'noopener noreferrer'); }
            }
            $node->replaceChild($clean, $child);
        }
    };
    $walk($root);

    $out = '';
    foreach ($root->childNodes as $c) $out .= $doc->saveHTML($c);
    $out = str_replace("\xC2\xA0", ' ', $out);
    $out = preg_replace('#<(p|li|strong|b|em|h[2-6])>\s*</\1>#', '', $out) ?? $out;
    return trim(preg_replace('/\n\s*\n+/', "\n", $out) ?? $out);
}

function html_to_text(string $html): string
{
    return trim(preg_replace('/\s+/', ' ', html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
}
/**
 * Allow-list HTML cleaner for blog posts. Same idea as clean_html(), but keeps what the blog editor produces:
 * images, text colour / size / font / spacing (as safe inline styles), alignment, tables and "section" boxes.
 * Every other attribute, script, event handler and unknown style is removed.
 */
function clean_blog_html(string $html): string
{
    $allowed = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'mark', 'span', 'div', 'ul', 'ol', 'li',
                'h2', 'h3', 'h4', 'a', 'blockquote', 'hr', 'img', 'figure', 'figcaption',
                'table', 'thead', 'tbody', 'tr', 'td', 'th', 'colgroup', 'col'];
    $rename = ['h1' => 'h2', 'h5' => 'h4', 'h6' => 'h4'];
    $drop = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea', 'noscript', 'svg', 'math', 'video', 'audio', 'link', 'meta', 'head', 'title'];
    $styleProps = ['color', 'background-color', 'font-size', 'font-family', 'line-height', 'text-align'];
    $cleanStyle = function (string $style) use ($styleProps): string {
        $out = [];
        foreach (explode(';', $style) as $decl) {
            $parts = explode(':', $decl, 2);
            if (count($parts) !== 2) continue;
            $prop = strtolower(trim($parts[0]));
            $val = trim($parts[1]);
            if (!in_array($prop, $styleProps, true) || $val === '' || strlen($val) > 120) continue;
            if (!preg_match('/^[#a-z0-9\s.,%()\'"\-]+$/i', $val) || preg_match('/url|expression|javascript|import/i', $val)) continue;
            $out[$prop] = $val;
        }
        $s = '';
        foreach ($out as $p => $v) $s .= "$p: $v; ";
        return trim($s);
    };
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="UTF-8"><div id="__root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
    libxml_clear_errors();
    $root = $doc->getElementById('__root');
    if (!$root) return '';
    $walk = function (DOMNode $node) use (&$walk, $doc, $allowed, $rename, $drop, $cleanStyle): void {
        for ($child = $node->firstChild; $child !== null; $child = $next) {
            $next = $child->nextSibling;
            if ($child instanceof DOMComment || $child instanceof DOMProcessingInstruction) { $node->removeChild($child); continue; }
            if (!($child instanceof DOMElement)) continue;
            $tag = strtolower($child->nodeName);
            if (in_array($tag, $drop, true)) { $node->removeChild($child); continue; }
            $walk($child);
            $target = $rename[$tag] ?? $tag;
            if (!in_array($target, $allowed, true)) {
                while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                $node->removeChild($child);
                continue;
            }
            $clean = $doc->createElement($target);
            while ($child->firstChild) $clean->appendChild($child->firstChild);
            $style = $cleanStyle((string)$child->getAttribute('style'));
            if ($style !== '' && !in_array($target, ['br', 'hr', 'img'], true)) $clean->setAttribute('style', $style);
            $class = trim((string)$child->getAttribute('class'));
            if ($target === 'div' && preg_match('/^pcs-section( pcs-section--(plain|card|note|highlight))?$/', $class)) $clean->setAttribute('class', $class);
            if ($target === 'a') {
                $href = trim((string)$child->getAttribute('href'));
                if (preg_match('#^(https?://|mailto:|tel:|/|\#)#i', $href)) {
                    $clean->setAttribute('href', $href);
                    if (preg_match('#^https?://#i', $href)) { $clean->setAttribute('target', '_blank'); $clean->setAttribute('rel', 'noopener noreferrer'); }
                }
            }
            if ($target === 'img') {
                $src = trim((string)$child->getAttribute('src'));
                if (!preg_match('#^(https://|/images/)#i', $src)) { $node->removeChild($child); continue; }
                $clean->setAttribute('src', $src);
                $clean->setAttribute('alt', mb_substr((string)$child->getAttribute('alt'), 0, 200));
                $clean->setAttribute('loading', 'lazy');
                foreach (['width', 'height'] as $dim) {
                    $d = (string)$child->getAttribute($dim);
                    if (preg_match('/^\d{1,4}$/', $d)) $clean->setAttribute($dim, $d);
                }
            }
            if (in_array($target, ['td', 'th'], true)) {
                foreach (['colspan', 'rowspan'] as $sp) {
                    $v = (string)$child->getAttribute($sp);
                    if (preg_match('/^\d{1,2}$/', $v)) $clean->setAttribute($sp, $v);
                }
            }
            $node->replaceChild($clean, $child);
        }
    };
    $walk($root);
    $out = '';
    foreach ($root->childNodes as $c) $out .= $doc->saveHTML($c);
    $out = str_replace("\xC2\xA0", ' ', $out);
    $out = preg_replace('#<(p|li|strong|b|em|h[2-4])>\s*</\1>#', '', $out) ?? $out;
    return trim($out);
}
/** Whole words per minute: a rough reading time for a blog post. */
function reading_minutes(string $html): int
{
    return max(1, (int)ceil(str_word_count(html_to_text(preg_replace('#</(p|h[1-6]|li|div|tr|blockquote)>#i', ' ', $html) ?? $html)) / 200));
}
