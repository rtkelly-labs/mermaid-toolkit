import { FlowchartLayout, Grid, type GridCoordinate } from '../grid';
import type { BoxChars, FlowchartDiagram } from '../types';

export class FlowchartRenderer {
  private grid: Grid;
  private layout: FlowchartLayout;

  constructor(chars: BoxChars, paddingX = 5, paddingY = 5, borderPadding = 1) {
    this.grid = new Grid(chars);
    this.layout = new FlowchartLayout(paddingX, paddingY, borderPadding);
  }

  render(diagram: FlowchartDiagram): string {
    this.grid.clear();

    this.layout.layoutNodes(diagram);
    for (const { id, label } of diagram.nodes) {
      const box = this.layout.getBox(id);
      if (box) this.grid.drawBox(box.x, box.y, box.width, box.height, label);
    }
    this.drawEdges(diagram);
    return this.grid.render();
  }

  private drawEdges(diagram: FlowchartDiagram): void {
    for (const edge of diagram.edges) {
      this.drawEdge(edge.from, edge.to, edge.label, diagram.direction);
    }
  }

  private drawEdge(
    fromId: string,
    toId: string,
    label: string | undefined,
    direction: FlowchartDiagram['direction'],
  ): void {
    const isHorizontal = direction === 'LR' || direction === 'RL';
    const fromPoint = this.layout.getConnectionPoint(
      fromId,
      isHorizontal ? 'right' : 'bottom',
    );
    const toPoint = this.layout.getConnectionPoint(
      toId,
      isHorizontal ? 'left' : 'top',
    );

    if (!fromPoint || !toPoint) return;

    if (isHorizontal) {
      this.drawHorizontalEdge(fromPoint, toPoint, label);
    } else {
      this.drawVerticalEdge(fromPoint, toPoint, label);
    }
  }

  private drawHorizontalEdge(
    from: GridCoordinate,
    to: GridCoordinate,
    label?: string,
  ): void {
    this.grid.drawHorizontalLine(from.x, to.x, from.y);
    this.grid.drawArrow(to.x, to.y, 'right');

    if (label) {
      const left = Math.min(from.x, to.x) + 1;
      this.grid.drawText(left, from.y - 1, label, Math.abs(to.x - from.x) - 1);
    }
  }

  private drawVerticalEdge(
    from: GridCoordinate,
    to: GridCoordinate,
    label?: string,
  ): void {
    this.grid.drawVerticalLine(from.x, from.y, to.y);
    this.grid.drawArrow(to.x, to.y, 'down');

    if (label) {
      const labelX = from.x + 2;
      const labelY = from.y + Math.floor((to.y - from.y) / 2);
      this.grid.drawText(labelX, labelY, label);
    }
  }

  getDimensions(): { width: number; height: number } {
    return this.grid.getDimensions();
  }
}
