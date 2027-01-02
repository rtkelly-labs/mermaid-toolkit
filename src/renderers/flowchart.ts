import { FlowchartLayout, Grid } from '../grid';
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
    const horizontal = diagram.direction === 'LR' || diagram.direction === 'RL';
    for (const edge of diagram.edges) {
      const from = this.layout.getConnectionPoint(
        edge.from,
        horizontal ? 'right' : 'bottom',
      );
      const to = this.layout.getConnectionPoint(
        edge.to,
        horizontal ? 'left' : 'top',
      );
      if (!from || !to) continue;

      if (horizontal) {
        this.grid.drawHorizontalLine(from.x, to.x, from.y);
        this.grid.drawArrow(to.x, to.y, 'right');
        if (edge.label) {
          // Returning edges have no forward span. Use the space reserved
          // after the source instead of clipping to the source box itself.
          const span = to.x - from.x - 1;
          this.grid.drawText(
            from.x + 1,
            from.y - 1,
            edge.label,
            span > 0 ? span : undefined,
          );
        }
      } else {
        this.grid.drawVerticalLine(from.x, from.y, to.y);
        this.grid.drawArrow(to.x, to.y, 'down');
        if (edge.label) {
          const labelY = from.y + Math.floor((to.y - from.y) / 2);
          this.grid.drawText(from.x + 2, labelY, edge.label);
        }
      }
    }
  }

  getDimensions(): { width: number; height: number } {
    return this.grid.getDimensions();
  }
}
