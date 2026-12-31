/**
 * Grid-based layout system for ASCII rendering
 *
 * Based on mermaid-ascii Go implementation:
 * - Each node occupies a 3x3 grid space (corners, edges, center)
 * - Grid coordinates map to character positions in output
 * - Intelligent junction merging for line intersections
 */

import { displayCells, displayWidth } from './display-width';
import type { BoxChars, FlowchartDiagram } from './types';

export interface GridCoordinate {
  x: number;
  y: number;
}

export enum CellType {
  Empty = 'empty',
  HorizontalLine = 'horizontal',
  VerticalLine = 'vertical',
  Corner = 'corner',
  Junction = 'junction',
  Arrow = 'arrow',
  Text = 'text',
  Box = 'box',
}

export interface GridCell {
  char: string;
  type: CellType;
  metadata?: {
    nodeId?: string;
    edgeId?: string;
    direction?: 'up' | 'down' | 'left' | 'right';
  };
}

/**
 * Grid represents the 2D character grid for ASCII rendering
 */
export class Grid {
  private cells: Map<string, GridCell> = new Map();
  private minX = Infinity;
  private maxX = -Infinity;
  private minY = Infinity;
  private maxY = -Infinity;
  private chars: BoxChars;

  constructor(chars: BoxChars) {
    this.chars = chars;
  }

  /**
   * Convert coordinate to string key for Map storage
   */
  private coordKey(x: number, y: number): string {
    return `${x},${y}`;
  }

  /**
   * Set a cell at the given coordinate
   */
  set(
    x: number,
    y: number,
    char: string,
    type: CellType,
    metadata?: GridCell['metadata'],
  ): void {
    this.cells.set(this.coordKey(x, y), { char, type, metadata });
    this.updateBounds(x, y);
  }

  /**
   * Get a cell at the given coordinate
   */
  get(x: number, y: number): GridCell | undefined {
    return this.cells.get(this.coordKey(x, y));
  }

  /**
   * Empty cells are spaces. Wide graphemes already fill their continuation cell.
   */
  getChar(x: number, y: number): string {
    return this.get(x, y)?.char ?? ' ';
  }

  /**
   * Update grid bounds as cells are added
   */
  private updateBounds(x: number, y: number): void {
    this.minX = Math.min(this.minX, x);
    this.maxX = Math.max(this.maxX, x);
    this.minY = Math.min(this.minY, y);
    this.maxY = Math.max(this.maxY, y);
  }

  /**
   * Draw a horizontal line from (x1, y) to (x2, y)
   */
  drawHorizontalLine(x1: number, x2: number, y: number): void {
    const startX = Math.min(x1, x2);
    const endX = Math.max(x1, x2);

    for (let x = startX; x <= endX; x++) {
      const existing = this.get(x, y);
      if (existing?.type === CellType.VerticalLine) {
        // Merge junction
        this.set(x, y, this.chars.junction, CellType.Junction);
      } else if (!existing || existing.type === CellType.Empty) {
        this.set(x, y, this.chars.horizontal, CellType.HorizontalLine);
      }
    }
  }

  /**
   * Draw a vertical line from (x, y1) to (x, y2)
   */
  drawVerticalLine(x: number, y1: number, y2: number): void {
    const startY = Math.min(y1, y2);
    const endY = Math.max(y1, y2);

    for (let y = startY; y <= endY; y++) {
      const existing = this.get(x, y);
      if (existing?.type === CellType.HorizontalLine) {
        // Merge junction
        this.set(x, y, this.chars.junction, CellType.Junction);
      } else if (!existing || existing.type === CellType.Empty) {
        this.set(x, y, this.chars.vertical, CellType.VerticalLine);
      }
    }
  }

  /**
   * Draw a box at the given position with the specified dimensions
   */
  drawBox(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
  ): void {
    // Top border
    this.set(x, y, this.chars.topLeft, CellType.Box);
    for (let i = 1; i < width - 1; i++) {
      this.set(x + i, y, this.chars.horizontal, CellType.Box);
    }
    this.set(x + width - 1, y, this.chars.topRight, CellType.Box);

    // Side borders
    for (let j = 1; j < height - 1; j++) {
      this.set(x, y + j, this.chars.vertical, CellType.Box);
      this.set(x + width - 1, y + j, this.chars.vertical, CellType.Box);
    }

    // Bottom border
    this.set(x, y + height - 1, this.chars.bottomLeft, CellType.Box);
    for (let i = 1; i < width - 1; i++) {
      this.set(x + i, y + height - 1, this.chars.horizontal, CellType.Box);
    }
    this.set(
      x + width - 1,
      y + height - 1,
      this.chars.bottomRight,
      CellType.Box,
    );

    this.drawText(x + 1, y + Math.floor(height / 2), label, width - 2);
  }

  /**
   * Draw an arrow at the given position pointing in the given direction
   */
  drawArrow(
    x: number,
    y: number,
    direction: 'up' | 'down' | 'left' | 'right',
  ): void {
    const arrowChars = {
      up: this.chars.arrowUp,
      down: this.chars.arrowDown,
      left: this.chars.arrowLeft,
      right: this.chars.arrowRight,
    };
    this.set(x, y, arrowChars[direction], CellType.Arrow, { direction });
  }

  /**
   * Centre text within an optional span, clipping only between graphemes.
   */
  drawText(x: number, y: number, text: string, span?: number): void {
    const cells = displayCells(text);
    let width = cells.length;
    if (span !== undefined) {
      width = Math.min(width, span);
      x += Math.floor((span - width) / 2);
      while (cells[width] === '') width--;
    }
    for (let i = 0; i < width; i++) {
      this.set(x + i, y, cells[i], CellType.Text);
    }
  }

  /**
   * Render the grid to a string
   */
  render(): string {
    if (this.cells.size === 0) {
      return '';
    }

    const lines: string[] = [];

    for (let y = this.minY; y <= this.maxY; y++) {
      let line = '';
      for (let x = this.minX; x <= this.maxX; x++) {
        line += this.getChar(x, y);
      }
      lines.push(line.trimEnd());
    }

    return lines.join('\n');
  }

  /**
   * Get grid dimensions
   */
  getDimensions(): { width: number; height: number } {
    return {
      width: this.maxX - this.minX + 1,
      height: this.maxY - this.minY + 1,
    };
  }

  /**
   * Clear the grid
   */
  clear(): void {
    this.cells.clear();
    this.minX = Infinity;
    this.maxX = -Infinity;
    this.minY = Infinity;
    this.maxY = -Infinity;
  }
}

/**
 * Layout calculator for positioning nodes in a flowchart
 */
export class FlowchartLayout {
  private boxes = new Map<
    string,
    GridCoordinate & { width: number; height: number }
  >();

  constructor(
    private paddingX: number = 5,
    private paddingY: number = 5,
    private borderPadding: number = 1,
  ) {}

  /**
   * Calculate the size of a node based on its label
   */
  calculateNodeSize(label: string): { width: number; height: number } {
    const labelWidth = displayWidth(label);
    const width = labelWidth + this.borderPadding * 2 + 2; // +2 for borders
    const height = 3 + this.borderPadding * 2 - 2; // Minimum height for a box
    return { width, height };
  }

  getBox(nodeId: string) {
    return this.boxes.get(nodeId);
  }

  /**
   * Get the connection point on a node for drawing edges
   */
  getConnectionPoint(
    nodeId: string,
    direction: 'top' | 'bottom' | 'left' | 'right',
  ): GridCoordinate | undefined {
    const box = this.getBox(nodeId);
    if (!box) return undefined;

    const { x, y, width, height } = box;
    const centerX = x + Math.floor(width / 2);
    const centerY = y + Math.floor(height / 2);

    switch (direction) {
      case 'top':
        return { x: centerX, y };
      case 'bottom':
        return { x: centerX, y: y + height - 1 };
      case 'left':
        return { x, y: centerY };
      case 'right':
        return { x: x + width - 1, y: centerY };
    }
  }

  /** Reserve enough columns after each source for its widest edge label. */
  layoutNodes({ direction, nodes, edges }: FlowchartDiagram): void {
    this.boxes.clear();
    const horizontal = direction === 'LR' || direction === 'RL';
    const gaps = new Map<string, number>();
    if (horizontal) {
      for (const { from, label } of edges) {
        if (label) {
          gaps.set(
            from,
            Math.max(gaps.get(from) ?? this.paddingX, displayWidth(label)),
          );
        }
      }
    }

    let x = 0;
    let y = 0;
    for (const { id, label } of nodes) {
      const { width, height } = this.calculateNodeSize(label || id);
      this.boxes.set(id, { x, y, width, height });
      if (horizontal) x += width + (gaps.get(id) ?? this.paddingX);
      else y += height + this.paddingY;
    }
  }
}
