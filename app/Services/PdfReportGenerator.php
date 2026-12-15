<?php

namespace App\Services;

class PdfReportGenerator
{
    /**
     * Generate a clean multi-page PDF 1.4 binary document without external dependencies.
     *
     * @param  array<int, string>  $summaryLines
     * @param  array<int, array<int, string>>  $rows
     * @param  array<int, string>  $headers
     */
    public function generate(
        string $title,
        string $subtitle,
        array $summaryLines,
        array $headers,
        array $rows,
    ): string {
        $linesPerPage = 44;
        $pageLines = [];

        $current = [];
        $current[] = $title;
        $current[] = $subtitle;
        $current[] = str_repeat('-', 96);

        foreach ($summaryLines as $line) {
            $current[] = $line;
        }

        $current[] = str_repeat('-', 96);
        $current[] = $this->formatTableRow($headers);
        $current[] = str_repeat('-', 96);

        foreach ($rows as $row) {
            if (count($current) >= $linesPerPage) {
                $pageLines[] = $current;
                $current = [
                    $title.' (cont.)',
                    $this->formatTableRow($headers),
                    str_repeat('-', 96),
                ];
            }
            $current[] = $this->formatTableRow($row);
        }

        $pageLines[] = $current;

        return $this->buildPdfDocument($title, $pageLines);
    }

    /**
     * @param  array<int, string>  $columns
     */
    private function formatTableRow(array $columns): string
    {
        $widths = [12, 26, 14, 18, 22];
        $formatted = [];

        foreach ($columns as $index => $col) {
            $width = $widths[$index] ?? 16;
            $clean = preg_replace('/[^\x20-\x7E]/', '', $col) ?? '';
            if (strlen($clean) > $width - 1) {
                $clean = substr($clean, 0, $width - 4).'...';
            }
            $formatted[] = str_pad($clean, $width);
        }

        return implode(' ', $formatted);
    }

    /**
     * @param  array<int, array<int, string>>  $pages
     */
    private function buildPdfDocument(string $title, array $pages): string
    {
        $objects = [];
        $pageObjectIds = [];

        // 1: Catalog, 2: Pages, 3: Font (Courier)
        $objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
        $objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>";

        $nextId = 4;

        foreach ($pages as $lines) {
            $contentId = $nextId++;
            $pageId = $nextId++;
            $pageObjectIds[] = $pageId;

            $stream = "BT\n/F1 9 Tf\n40 755 Td\n13 TL\n";
            foreach ($lines as $idx => $line) {
                $escaped = $this->escapePdfText($line);
                if ($idx === 0) {
                    $stream .= "({$escaped}) Tj\n";
                } else {
                    $stream .= "T* ({$escaped}) Tj\n";
                }
            }
            $stream .= "ET";

            $length = strlen($stream);
            $objects[$contentId] = "<< /Length {$length} >>\nstream\n{$stream}\nendstream";
            $objects[$pageId] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {$contentId} 0 R >>";
        }

        $kids = implode(' ', array_map(fn (int $id): string => "{$id} 0 R", $pageObjectIds));
        $count = count($pageObjectIds);
        $objects[2] = "<< /Type /Pages /Kids [{$kids}] /Count {$count} >>";

        ksort($objects);

        $pdf = "%PDF-1.4\n";
        $offsets = [0];

        foreach ($objects as $id => $body) {
            $offsets[$id] = strlen($pdf);
            $pdf .= "{$id} 0 obj\n{$body}\nendobj\n";
        }

        $xrefOffset = strlen($pdf);
        $maxId = max(array_keys($objects));
        $pdf .= "xref\n0 ".($maxId + 1)."\n";
        $pdf .= "0000000000 65535 f \n";

        for ($i = 1; $i <= $maxId; $i++) {
            $offset = $offsets[$i] ?? 0;
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }

        $safeTitle = $this->escapePdfText($title);
        $pdf .= "trailer\n<< /Size ".($maxId + 1)." /Root 1 0 R /Info << /Title ({$safeTitle}) /Author (Eleazar Federio) >> >>\n";
        $pdf .= "startxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }

    private function escapePdfText(string $text): string
    {
        $clean = preg_replace('/[^\x20-\x7E]/', '', $text) ?? '';

        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $clean);
    }
}
