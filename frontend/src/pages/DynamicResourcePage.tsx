import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { DynamicResourceList } from '../components/DynamicResourceList';
import { DynamicResourceDetail } from '../components/DynamicResourceDetail';

export const DynamicResourcePage: React.FC = () => {
  const { apiType, category } = useParams<{ apiType: string; category: string }>();
  const [selectedResource, setSelectedResource] = useState<any | null>(null);

  if (!apiType || !category) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Invalid resource path
      </div>
    );
  }

  const validApiType = apiType as 'pro' | 'classic';

  if (selectedResource) {
    return (
      <div className="p-6">
        <DynamicResourceDetail
          category={category}
          apiType={validApiType}
          resourceId={selectedResource.id}
          onBack={() => setSelectedResource(null)}
        />
      </div>
    );
  }

  return (
    <div className="p-6">
      <DynamicResourceList
        category={category}
        apiType={validApiType}
        onItemSelect={setSelectedResource}
      />
    </div>
  );
};