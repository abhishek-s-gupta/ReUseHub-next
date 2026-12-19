import { fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Button,
  Card,
  Input,
  ItemCardSkeleton,
  Select,
  Skeleton,
  Tag,
  Textarea,
  ToastProvider,
  useToast,
} from '@/components/ui';

function ToastTester() {
  const { toast } = useToast();
  return (
    <Button
      variant="primary"
      onClick={() =>
        toast({
          title: 'Item saved',
          description: 'Added to your campus bookmarks.',
          variant: 'warning',
          duration: 0,
        })
      }
    >
      Trigger toast
    </Button>
  );
}

describe('UI design system primitives', () => {
  it('renders Button variants with ink contrast on primary', () => {
    const { rerender } = render(<Button variant="primary">Browse items</Button>);
    const primaryBtn = screen.getByRole('button', { name: 'Browse items' });
    expect(primaryBtn).toHaveClass('bg-persimmon', 'text-ink');

    rerender(<Button variant="dark">Sign in</Button>);
    expect(screen.getByRole('button', { name: 'Sign in' })).toHaveClass('bg-ink', 'text-paper');

    rerender(<Button variant="outline">List an item</Button>);
    expect(screen.getByRole('button', { name: 'List an item' })).toHaveClass('border', 'text-ink');
  });

  it('renders Tag with contrast-safe ink text on butter and persimmon', () => {
    render(
      <>
        <Tag variant="butter">Pending</Tag>
        <Tag variant="persimmon">Hot</Tag>
        <Tag variant="available">Available</Tag>
      </>,
    );
    expect(screen.getByText('Pending')).toHaveClass('bg-butter', 'text-ink');
    expect(screen.getByText('Hot')).toHaveClass('bg-persimmon', 'text-ink');
    expect(screen.getByText('Available')).toHaveClass('bg-sage-tint', 'text-pine');
  });

  it('renders Card surfaces correctly', () => {
    render(
      <Card surface="pine" radius="panel" data-testid="pine-card">
        Pine surface
      </Card>,
    );
    const card = screen.getByTestId('pine-card');
    expect(card).toHaveClass('bg-pine', 'text-paper', 'rounded-panel');
  });

  it('associates labels and error messages for Input, Select, and Textarea', () => {
    render(
      <form>
        <Input label="Item name" error="Required" placeholder="Arduino kit" />
        <Select
          label="Category"
          defaultValue="electronics"
          options={[{ value: 'electronics', label: 'Electronics' }]}
        />
        <Textarea label="Notes" hint="Include condition details." />
      </form>,
    );

    const input = screen.getByLabelText('Item name');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');

    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Notes')).toBeInTheDocument();
    expect(screen.getByText('Include condition details.')).toBeInTheDocument();
  });

  it('renders Skeleton and ItemCardSkeleton with reduced-motion safety', () => {
    render(
      <>
        <Skeleton data-testid="base-skeleton" variant="text" className="w-24" />
        <ItemCardSkeleton />
      </>,
    );
    expect(screen.getByTestId('base-skeleton')).toHaveClass('motion-reduce:animate-none');
    expect(screen.getByRole('status', { name: 'Loading item' })).toBeInTheDocument();
  });

  it('shows and dismisses Toast notifications via ToastProvider', async () => {
    render(
      <ToastProvider>
        <ToastTester />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger toast' }));
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('Item saved');
    expect(status).toHaveClass('bg-butter', 'text-ink');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification: Item saved' }));
    await waitForElementToBeRemoved(() => screen.queryByText('Item saved'));
    expect(screen.queryByText('Item saved')).not.toBeInTheDocument();
  });
});
