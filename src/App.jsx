import { useEffect, useState } from 'react';

async function fetchItems() {
  const response = await fetch('/api/items');
  if (!response.ok) {
    throw new Error(`Failed to load items (${response.status}).`);
  }

  const items = await response.json();
  if (!Array.isArray(items)) {
    throw new Error('Failed to load items: the server returned invalid data.');
  }

  return items;
}

function ItemList({ items, onSelect }) {
  if (items.length === 0) {
    return <p>No items yet.</p>;
  }

  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onSelect(item)}>
            {item.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function ItemDetail({ item, onClose }) {
  if (!item) {
    return null;
  }

  return (
    <section aria-label="Item details">
      <h2>{item.name}</h2>
      {item.price !== undefined && <p>Price: ${Number(item.price).toFixed(2)}</p>}
      {item.description && <p>{item.description}</p>}
      <button type="button" onClick={onClose}>Back to items</button>
    </section>
  );
}

function AddItemForm({ onAdd, submitting }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Name is required.');
      return;
    }

    setError('');
    const added = await onAdd(trimmedName);
    if (added) {
      setName('');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add an item</h2>
      <label htmlFor="item-name">Name</label>
      <input
        id="item-name"
        name="name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'item-name-error' : undefined}
      />
      {error && <p id="item-name-error" role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Adding...' : 'Add item'}
      </button>
    </form>
  );
}

export default function App() {
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchItems()
      .then((loadedItems) => {
        if (active) {
          setItems(loadedItems);
          setError('');
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Something went wrong while loading items.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function addItem(name) {
    setSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        throw new Error(`Failed to add item (${response.status}).`);
      }

      const createdItem = await response.json();
      const refreshedItems = await fetchItems();
      setItems((currentItems) => {
        const combinedItems = [...refreshedItems];
        if (!combinedItems.some((item) => item.id === createdItem.id)) {
          combinedItems.push(createdItem);
        }
        return combinedItems;
      });
      return true;
    } catch (requestError) {
      setError(requestError.message || 'Something went wrong while adding the item.');
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Items</h1>
      {loading ? (
        <p role="status">Loading items...</p>
      ) : (
        <>
          {error && <p role="alert">Error: {error}</p>}
          <ItemList items={items} onSelect={setSelectedItem} />
          <ItemDetail item={selectedItem} onClose={() => setSelectedItem(null)} />
          <AddItemForm onAdd={addItem} submitting={submitting} />
        </>
      )}
    </main>
  );
}
