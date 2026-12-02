import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPublicProfile } from '../../services/profileService';
import { useAuth } from '../../context/AuthContext';
import GeneratedPortfolio from '../../components/portfolio/GeneratedPortfolio';
import LoadingScreen from '../../components/common/LoadingScreen';
import { Lock } from 'lucide-react';

export default function PublicProfilePage() {
  const { username } = useParams();
  const { user: loggedInUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getPublicProfile(username);
      setData(res.data?.data || res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Profile is private or does not exist.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingScreen message="Generating student portfolio..." />;

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] bg-studio-grid flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF3E8] text-[#9F8566] border border-[#E1C29B] flex items-center justify-center mb-4 shadow-sm">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-3xl font-semibold text-[#1C1814] mb-2">Portfolio Unavailable</h2>
        <p className="text-sm text-[#645D54] max-w-md mb-6">{error || 'This student portfolio is private.'}</p>
        <Link to="/" className="btn-primary !py-2.5 !px-6 !text-sm">
          Explore ACE Platform
        </Link>
      </div>
    );
  }

  const isOwner =
    !!loggedInUser &&
    (loggedInUser.username === data?.user?.username ||
      (loggedInUser.aceId && loggedInUser.aceId === data?.user?.aceId));

  return <GeneratedPortfolio data={data} isOwner={isOwner} />;
}
