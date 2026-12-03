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
